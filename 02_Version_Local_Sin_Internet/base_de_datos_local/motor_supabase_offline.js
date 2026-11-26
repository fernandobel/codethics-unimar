/**
 * ============================================================================
 * CODETHICS (UNIMAR) — MOTOR DE BASE DE DATOS LOCAL SIN INTERNET (OFFLINE)
 * ============================================================================
 * Este módulo intercepta de forma transparente las peticiones REST dirigidas a
 * Supabase y al Agente IA cuando se ejecuta la versión local sin conexión,
 * almacenando todas las tablas de manera persistente en `localStorage`.
 *
 * Funcionalidades soportadas 100% sin internet:
 *  - Inicio de sesión y registro de estudiantes (bloqueando correos y cédulas duplicadas).
 *  - Sistema de rachas diarias y Leaderboard persistente (+50 PTS / +150 PTS).
 *  - Cartelera de Avisos del Docente (crear, editar y quitar avisos en Inicio).
 *  - Temáticas del Foro administrables por el Docente (crear, editar y quitar).
 *  - Foro Chat Estudiantil con comentarios, respuestas y fragmentos Dart.
 *  - Rotación local verificada de Quests, Noticias y Ejemplos con el botón Docente.
 *  - Panel completo de Base de Datos para el rol Administrador (CRUD en 7 tablas).
 *  - Exportación de respaldo JSON y restauración de datos semilla con un clic.
 * ============================================================================
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'codethics_unimar_bd_local_v1';
  var SUPABASE_HOST = 'sqdsjmhyajuvllgpsucr.supabase.co';
  var nativeFetch = window.fetch ? window.fetch.bind(window) : null;

  function clonarProfundo(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function extraerDigitosCedula(valor) {
    return String(valor || '').replace(/\D/g, '');
  }

  function obtenerSemillaInicial() {
    var base = window.CODETHICS_DATOS_INICIALES || {};
    return {
      compaprende_usuarios: Array.isArray(base.compaprende_usuarios) ? clonarProfundo(base.compaprende_usuarios) : [],
      compaprende_avisos: Array.isArray(base.compaprende_avisos) ? clonarProfundo(base.compaprende_avisos) : [],
      compaprende_tematicas_foro: Array.isArray(base.compaprende_tematicas_foro) ? clonarProfundo(base.compaprende_tematicas_foro) : [],
      compaprende_foro: Array.isArray(base.compaprende_foro) ? clonarProfundo(base.compaprende_foro) : [],
      compaprende_respuestas: Array.isArray(base.compaprende_respuestas) ? clonarProfundo(base.compaprende_respuestas) : [],
      compaprende_noticias: Array.isArray(base.compaprende_noticias) ? clonarProfundo(base.compaprende_noticias) : [],
      compaprende_quests: Array.isArray(base.compaprende_quests) ? clonarProfundo(base.compaprende_quests) : [],
      compaprende_ejemplos: Array.isArray(base.compaprende_ejemplos) ? clonarProfundo(base.compaprende_ejemplos) : []
    };
  }

  function cargarBD() {
    try {
      var guardado = window.localStorage.getItem(STORAGE_KEY);
      if (guardado) {
        var parsed = JSON.parse(guardado);
        var semilla = obtenerSemillaInicial();
        Object.keys(semilla).forEach(function (tabla) {
          if (!Array.isArray(parsed[tabla])) {
            parsed[tabla] = semilla[tabla];
          }
        });
        return parsed;
      }
    } catch (e) {
      console.warn('[Codethics Offline] Inicializando nueva base de datos local:', e);
    }
    var inicial = obtenerSemillaInicial();
    guardarBD(inicial);
    return inicial;
  }

  function guardarBD(bd) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bd));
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
    var digitosNuevos = extraerDigitosCedula(candidato.cedula);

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
      if (digitosNuevos && extraerDigitosCedula(u.cedula) === digitosNuevos) {
        return {
          code: '23505',
          message: 'duplicate key value violates unique constraint "compaprende_usuarios_cedula_digitos_uk"',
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
        if (!nuevo.created_at) {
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

  // Interceptor global de fetch para modo 100% sin internet
  window.fetch = async function (input, init) {
    var urlTexto = typeof input === 'string' ? input : input && input.url ? input.url : '';
    if (urlTexto.indexOf(SUPABASE_HOST) !== -1) {
      var urlObj = new URL(urlTexto);
      if (urlObj.pathname.indexOf('/rest/v1/') !== -1) {
        return manejarRestLocal(urlObj, init);
      }
      if (urlObj.pathname.indexOf('/functions/v1/compaprende-agente-ia') !== -1) {
        // Respuesta instantánea para que Codethics use su banco local verificado sin esperar red
        return crearRespuestaJSON(
          {
            ok: false,
            modo: 'local_sin_internet',
            mensaje: 'Motor local verificado activo sin necesidad de internet.'
          },
          200
        );
      }
    }
    if (nativeFetch) {
      return nativeFetch(input, init);
    }
    throw new Error('Red no disponible en modo sin internet');
  };

  // Inicializar base de datos local al arrancar y montar píldora discreta de respaldo offline
  cargarBD();

  window.addEventListener('DOMContentLoaded', function () {
    var barra = document.createElement('div');
    barra.id = 'codethics-offline-pill';
    barra.style.cssText =
      'position:fixed;bottom:14px;right:14px;z-index:9999;font-family:Segoe UI,Roboto,Arial,sans-serif;';

    var abierto = false;
    function renderizarPildora() {
      if (!abierto) {
        barra.innerHTML =
          '<button type="button" id="btn-toggle-offline" style="background:#002855;color:#FFFFFF;border:1.5px solid #90CAF9;border-radius:999px;padding:6px 13px;font-size:11.5px;font-weight:800;cursor:pointer;box-shadow:0 6px 18px rgba(0,24,55,0.38);display:flex;align-items:center;gap:6px;">' +
          '<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#00E676;"></span>' +
          'MODO LOCAL SIN INTERNET · BD EN PC' +
          '</button>';
        barra.querySelector('#btn-toggle-offline').onclick = function () {
          abierto = true;
          renderizarPildora();
        };
      } else {
        barra.innerHTML =
          '<div style="background:#001F42;color:#FFFFFF;border:2px solid #90CAF9;border-radius:12px;padding:12px 14px;width:275px;box-shadow:0 12px 28px rgba(0,15,40,0.55);">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
          '<strong style="font-size:12px;color:#90CAF9;">📴 BASE DE DATOS LOCAL (PC)</strong>' +
          '<button type="button" id="btn-cerrar-offline" style="background:transparent;border:none;color:#90CAF9;font-weight:900;cursor:pointer;font-size:13px;">✕</button>' +
          '</div>' +
          '<p style="font-size:11.5px;color:#E1EFFE;margin:0 0 9px 0;line-height:1.4;">Todos los cambios, puntos, rachas, avisos y foros se guardan en este equipo sin internet.</p>' +
          '<div style="display:flex;flex-direction:column;gap:6px;">' +
          '<button type="button" id="btn-exportar-bd" style="background:#1E88E5;color:#FFFFFF;border:none;border-radius:6px;padding:6px 10px;font-size:11.5px;font-weight:800;cursor:pointer;">💾 Exportar Respaldo JSON</button>' +
          '<button type="button" id="btn-restaurar-bd" style="background:#003876;color:#FFFFFF;border:1px solid #90CAF9;border-radius:6px;padding:6px 10px;font-size:11.5px;font-weight:800;cursor:pointer;">🔄 Restaurar Datos Originales</button>' +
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
          cargarBD();
          window.location.reload();
        };
      }
    }

    renderizarPildora();
    document.body.appendChild(barra);
  });
})();
