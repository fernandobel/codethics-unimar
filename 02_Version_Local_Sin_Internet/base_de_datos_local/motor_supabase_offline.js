(function () {
  'use strict';

  var STORAGE_KEY = 'codethics_unimar_bd_local_v4_limpia';
  var PREV_STORAGE_KEY = 'codethics_unimar_bd_local_v3_figma_cifrada';
  var SUPABASE_HOST = 'sqdsjmhyajuvllgpsucr.supabase.co';
  var nativeFetch = window.fetch ? window.fetch.bind(window) : null;

  var TABLAS_ACTIVAS = [
    'compaprende_usuarios',
    'compaprende_quests',
    'compaprende_ejemplos',
    'compaprende_avisos',
    'compaprende_tematicas_foro',
    'compaprende_foro'
  ];

  function clonarProfundo(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function obtenerClaveUnicaCedula(valor) {
    var s = String(valor || '').trim();
    if (s.indexOf('ced_enc$') === 0) {
      return s.split('$')[1] || s;
    }
    return s.replace(/\D/g, '');
  }

  function esIdObsoletoIA(idValor) {
    var s = String(idValor || '');
    return (
      s.indexOf('q-ia-') === 0 ||
      s.indexOf('q-8am-') === 0 ||
      s.indexOf('q-verif-') === 0 ||
      s.indexOf('ej-ia-') === 0 ||
      s.indexOf('ej-8am-') === 0 ||
      s.indexOf('ej-verif-') === 0
    );
  }

  function obtenerSemillaInicial() {
    var base = window.CODETHICS_DATOS_INICIALES || {};
    var semilla = {};
    TABLAS_ACTIVAS.forEach(function (tabla) {
      semilla[tabla] = Array.isArray(base[tabla]) ? clonarProfundo(base[tabla]) : [];
    });
    return semilla;
  }

  function migrarDatosPreviosSiExisten(semilla) {
    try {
      var rawPrev = window.localStorage.getItem(PREV_STORAGE_KEY);
      if (!rawPrev) return semilla;
      var prev = JSON.parse(rawPrev);
      if (!prev || typeof prev !== 'object') return semilla;

      // Conservar usuarios adicionales registrados localmente
      if (Array.isArray(prev.compaprende_usuarios)) {
        prev.compaprende_usuarios.forEach(function (uPrev) {
          if (!uPrev || !uPrev.correo) return;
          var yaExiste = semilla.compaprende_usuarios.some(function (uBase) {
            return String(uBase.correo || '').toLowerCase() === String(uPrev.correo || '').toLowerCase();
          });
          if (!yaExiste) {
            semilla.compaprende_usuarios.push(uPrev);
          }
        });
      }

      // Conservar quests y ejemplos creados por el profesor en local sin borrar las base
      ['compaprende_quests', 'compaprende_ejemplos'].forEach(function (tabla) {
        if (Array.isArray(prev[tabla])) {
          prev[tabla].forEach(function (filaPrev) {
            if (!filaPrev || !filaPrev.id || esIdObsoletoIA(filaPrev.id)) return;
            delete filaPrev.ciclo_id;
            var idx = semilla[tabla].findIndex(function (f) {
              return String(f.id) === String(filaPrev.id);
            });
            if (idx >= 0) {
              semilla[tabla][idx] = filaPrev;
            } else {
              semilla[tabla].push(filaPrev);
            }
          });
        }
      });

      window.localStorage.removeItem(PREV_STORAGE_KEY);
    } catch (e) {
      console.warn('[Codethics Offline] Omisión de migración previa:', e);
    }
    return semilla;
  }

  function cargarBD() {
    try {
      var guardado = window.localStorage.getItem(STORAGE_KEY);
      if (guardado) {
        var parsed = JSON.parse(guardado);
        var semilla = obtenerSemillaInicial();
        var limpio = {};
        TABLAS_ACTIVAS.forEach(function (tabla) {
          if (Array.isArray(parsed[tabla]) && parsed[tabla].length > 0) {
            limpio[tabla] = parsed[tabla].filter(function (f) {
              return f && !esIdObsoletoIA(f.id);
            });
            if (limpio[tabla].length === 0 && semilla[tabla].length > 0) {
              limpio[tabla] = semilla[tabla];
            }
          } else {
            limpio[tabla] = semilla[tabla];
          }
        });
        return limpio;
      }
    } catch (e) {
      console.warn('[Codethics Offline] Inicializando nueva base de datos local:', e);
    }
    var inicial = migrarDatosPreviosSiExisten(obtenerSemillaInicial());
    guardarBD(inicial);
    return inicial;
  }

  function guardarBD(bd) {
    try {
      var soloActivas = {};
      TABLAS_ACTIVAS.forEach(function (tabla) {
        soloActivas[tabla] = Array.isArray(bd[tabla]) ? bd[tabla] : [];
      });
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(soloActivas));
    } catch (e) {
      console.error('[Codethics Offline] Error guardando en localStorage:', e);
    }
  }

  function crearRespuestaJSON(cuerpo, status) {
    var codigo = status || 200;
    var texto = cuerpo === null || cuerpo === undefined ? '' : JSON.stringify(cuerpo);
    return new Response(texto, {
      status: codigo,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  }

  function coincideFiltro(fila, columna, expresion) {
    var valorFila = fila ? fila[columna] : undefined;
    if (expresion.indexOf('eq.') === 0) {
      var buscado = expresion.slice(3);
      if (buscado === 'true') return Boolean(valorFila) === true;
      if (buscado === 'false') return Boolean(valorFila) === false;
      if (buscado === 'null') return valorFila === null || valorFila === undefined;
      return String(valorFila) === buscado;
    }
    if (expresion.indexOf('neq.') === 0) {
      var distinto = expresion.slice(4);
      return String(valorFila) !== distinto;
    }
    if (expresion.indexOf('ilike.') === 0) {
      var patron = expresion.slice(6).toLowerCase().replace(/%/g, '');
      return String(valorFila || '').toLowerCase() === patron || String(valorFila || '').toLowerCase().indexOf(patron) !== -1;
    }
    return true;
  }

  function filtrarFilas(filas, searchParams) {
    var reservadas = { select: true, order: true, limit: true, offset: true, on_conflict: true };
    var resultado = filas.filter(function (fila) {
      var pasa = true;
      searchParams.forEach(function (valor, clave) {
        if (reservadas[clave]) return;
        if (!coincideFiltro(fila, clave, valor)) {
          pasa = false;
        }
      });
      return pasa;
    });

    var orden = searchParams.get('order');
    if (orden) {
      var partes = orden.split(',')[0].split('.');
      var col = partes[0];
      var dir = (partes[1] || 'asc').toLowerCase();
      resultado = resultado.slice().sort(function (a, b) {
        var va = a ? a[col] : null;
        var vb = b ? b[col] : null;
        if (va === vb) return 0;
        if (va === null || va === undefined) return 1;
        if (vb === null || vb === undefined) return -1;
        if (typeof va === 'number' && typeof vb === 'number') {
          return dir === 'desc' ? vb - va : va - vb;
        }
        var sa = String(va);
        var sb = String(vb);
        return dir === 'desc' ? sb.localeCompare(sa) : sa.localeCompare(sb);
      });
    }

    var limite = parseInt(searchParams.get('limit') || '', 10);
    if (!isNaN(limite) && limite > 0) {
      resultado = resultado.slice(0, limite);
    }
    return resultado;
  }

  function siguienteIdNumerico(filas) {
    return (
      filas.reduce(function (max, item) {
        var n = Number(item && item.id);
        return !isNaN(n) && n > max ? n : max;
      }, 0) + 1
    );
  }

  function validarUnicidadUsuario(filasUsuarios, candidato, idIgnorar) {
    var correoNuevo = String(candidato.correo || '').trim().toLowerCase();
    var claveCedulaNueva = obtenerClaveUnicaCedula(candidato.cedula);

    for (var i = 0; i < filasUsuarios.length; i++) {
      var u = filasUsuarios[i];
      if (idIgnorar !== undefined && idIgnorar !== null && String(u.id) === String(idIgnorar)) {
        continue;
      }
      if (correoNuevo && String(u.correo || '').trim().toLowerCase() === correoNuevo) {
        return {
          code: '23505',
          message: 'duplicate key value violates unique constraint "compaprende_usuarios_correo_lower_uk"',
          details: 'Ya existe una cuenta registrada con este correo electrónico.'
        };
      }
      if (claveCedulaNueva && obtenerClaveUnicaCedula(u.cedula) === claveCedulaNueva) {
        return {
          code: '23505',
          message: 'duplicate key value violates unique constraint "compaprende_usuarios_cedula_blind_uk"',
          details: 'Ya existe una cuenta registrada con este número de cédula.'
        };
      }
    }
    return null;
  }

  async function manejarRestLocal(urlObj, init) {
    var metodo = String((init && init.method) || 'GET').toUpperCase();
    var segmentos = urlObj.pathname.split('/rest/v1/');
    var tabla = (segmentos[1] || '').split('/')[0];
    var bd = cargarBD();

    if (!Array.isArray(bd[tabla])) {
      bd[tabla] = [];
    }

    var filasTabla = bd[tabla];
    var params = urlObj.searchParams;

    if (metodo === 'GET') {
      var seleccionadas = filtrarFilas(filasTabla, params);
      return crearRespuestaJSON(clonarProfundo(seleccionadas), 200);
    }

    var cuerpoRaw = init && init.body ? JSON.parse(init.body) : {};
    var preferHeader = '';
    if (init && init.headers) {
      preferHeader = String(init.headers.Prefer || init.headers.prefer || '');
    }

    if (metodo === 'POST') {
      var listaInsertar = Array.isArray(cuerpoRaw) ? cuerpoRaw : [cuerpoRaw];
      var colConflicto = params.get('on_conflict') || (preferHeader.indexOf('merge-duplicates') !== -1 ? 'id' : '');
      var insertados = [];

      for (var i = 0; i < listaInsertar.length; i++) {
        var nuevo = clonarProfundo(listaInsertar[i]);
        delete nuevo.ciclo_id;
        if (!nuevo.created_at && tabla !== 'compaprende_quests' && tabla !== 'compaprende_ejemplos') {
          nuevo.created_at = new Date().toISOString();
        }

        if (tabla === 'compaprende_usuarios') {
          var idxExistenteU = colConflicto
            ? filasTabla.findIndex(function (f) {
                return String(f[colConflicto]) === String(nuevo[colConflicto]);
              })
            : -1;
          var errDup = validarUnicidadUsuario(
            filasTabla,
            nuevo,
            idxExistenteU >= 0 ? filasTabla[idxExistenteU].id : null
          );
          if (errDup) {
            return crearRespuestaJSON(errDup, 409);
          }
          if (nuevo.id === undefined || nuevo.id === null || nuevo.id === '') {
            nuevo.id = siguienteIdNumerico(filasTabla);
          }
          if (!nuevo.rol) nuevo.rol = 'usuario';
          if (nuevo.racha_dias === undefined) nuevo.racha_dias = 1;
          if (nuevo.mejor_racha === undefined) nuevo.mejor_racha = 1;
        } else if (tabla === 'compaprende_avisos') {
          if (nuevo.id === undefined || nuevo.id === null || nuevo.id === '') {
            nuevo.id = siguienteIdNumerico(filasTabla);
          }
        } else if (nuevo.id === undefined || nuevo.id === null || nuevo.id === '') {
          nuevo.id = tabla + '_' + Date.now() + '_' + i;
        }

        if (colConflicto && nuevo[colConflicto] !== undefined) {
          var idxUpsert = filasTabla.findIndex(function (f) {
            return String(f[colConflicto]) === String(nuevo[colConflicto]);
          });
          if (idxUpsert >= 0) {
            filasTabla[idxUpsert] = Object.assign({}, filasTabla[idxUpsert], nuevo);
            insertados.push(filasTabla[idxUpsert]);
            continue;
          }
        }

        filasTabla.push(nuevo);
        insertados.push(nuevo);
      }

      guardarBD(bd);
      return crearRespuestaJSON(clonarProfundo(insertados), 201);
    }

    if (metodo === 'PATCH') {
      var objetivos = filtrarFilas(filasTabla, params);
      var actualizados = [];

      for (var j = 0; j < objetivos.length; j++) {
        var filaObj = objetivos[j];
        var candidatoPatch = Object.assign({}, filaObj, cuerpoRaw);
        if (tabla === 'compaprende_usuarios') {
          var errPatch = validarUnicidadUsuario(filasTabla, candidatoPatch, filaObj.id);
          if (errPatch) {
            return crearRespuestaJSON(errPatch, 409);
          }
        }
        Object.assign(filaObj, clonarProfundo(cuerpoRaw));
        actualizados.push(filaObj);
      }

      guardarBD(bd);
      return crearRespuestaJSON(clonarProfundo(actualizados), 200);
    }

    if (metodo === 'DELETE') {
      var aEliminar = filtrarFilas(filasTabla, params);
      bd[tabla] = filasTabla.filter(function (fila) {
        return aEliminar.indexOf(fila) === -1;
      });
      guardarBD(bd);
      return crearRespuestaJSON([], 200);
    }

    return crearRespuestaJSON({ error: 'Método no soportado' }, 405);
  }

  window.fetch = async function (input, init) {
    var urlTexto = typeof input === 'string' ? input : input && input.url ? input.url : '';
    if (urlTexto.indexOf(SUPABASE_HOST) !== -1) {
      var urlObj = new URL(urlTexto);
      if (urlObj.pathname.indexOf('/rest/v1/') !== -1) {
        return manejarRestLocal(urlObj, init);
      }
    }
    if (nativeFetch) {
      return nativeFetch(input, init);
    }
    throw new Error('Red no disponible en modo sin internet');
  };
  cargarBD();

  window.addEventListener('DOMContentLoaded', function () {
    var barra = document.createElement('div');
    barra.id = 'codethics-offline-pill';
    barra.style.cssText =
      'position:fixed;bottom:14px;right:14px;z-index:9999;font-family:Inter,Segoe UI,Roboto,Arial,sans-serif;';

    var abierto = false;
    function renderizarPildora() {
      if (!abierto) {
        barra.innerHTML =
          '<button type="button" id="btn-toggle-offline" style="background:#201b55;color:#FFFFFF;border:1px solid #4b4478;border-radius:999px;padding:7px 14px;font-size:11.5px;font-weight:600;cursor:pointer;box-shadow:0 8px 22px rgba(32,27,85,0.32);display:flex;align-items:center;gap:7px;">' +
          '<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#caef76;"></span>' +
          'Modo Local Sin Internet · BD Cifrada' +
          '</button>';
        barra.querySelector('#btn-toggle-offline').onclick = function () {
          abierto = true;
          renderizarPildora();
        };
      } else {
        barra.innerHTML =
          '<div style="background:#201b55;color:#FFFFFF;border:1px solid #4b4478;border-radius:14px;padding:14px 16px;width:min(280px,calc(100vw - 28px));box-shadow:0 16px 34px rgba(23,29,53,0.45);">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
          '<strong style="font-size:12px;color:#caef76;">📴 Base de Datos Local (PC)</strong>' +
          '<button type="button" id="btn-cerrar-offline" style="background:transparent;border:none;color:#d9d6ff;font-weight:700;cursor:pointer;font-size:13px;">✕</button>' +
          '</div>' +
          '<p style="font-size:11.5px;color:#cbc8e8;margin:0 0 10px 0;line-height:1.45;">6 tablas funcionales limpias (usuarios cifrados, quests, ejemplos, avisos, temáticas y foro) guardadas sin internet.</p>' +
          '<div style="display:flex;flex-direction:column;gap:6px;">' +
          '<button type="button" id="btn-exportar-bd" style="background:#5146e5;color:#FFFFFF;border:none;border-radius:8px;padding:7px 10px;font-size:11.5px;font-weight:600;cursor:pointer;">💾 Exportar Respaldo JSON</button>' +
          '<button type="button" id="btn-restaurar-bd" style="background:#2c2753;color:#FFFFFF;border:1px solid #4b4478;border-radius:8px;padding:7px 10px;font-size:11.5px;font-weight:600;cursor:pointer;">🔄 Restaurar Datos Originales</button>' +
          '</div>' +
          '</div>';
        barra.querySelector('#btn-cerrar-offline').onclick = function () {
          abierto = false;
          renderizarPildora();
        };
        barra.querySelector('#btn-exportar-bd').onclick = function () {
          var datos = window.localStorage.getItem(STORAGE_KEY) || '{}';
          var blob = new Blob([datos], { type: 'application/json;charset=utf-8' });
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'respaldo_codethics_local_' + new Date().toISOString().slice(0, 10) + '.json';
          a.click();
        };
        barra.querySelector('#btn-restaurar-bd').onclick = function () {
          window.localStorage.removeItem(STORAGE_KEY);
          window.localStorage.removeItem(PREV_STORAGE_KEY);
          cargarBD();
          window.location.reload();
        };
      }
    }

    renderizarPildora();
    document.body.appendChild(barra);
  });
})();
