import React, { useState, useEffect, useRef } from 'react';

// ============================================================================
// ÍCONOS SVG DESCARGADOS DEL DISEÑO OFICIAL DE FIGMA (100% LOCALES)
// ============================================================================
const FIGMA_ICONS = {
  home: '/figma-icons/icono-home.svg',
  forum: '/figma-icons/icono-forum.svg',
  code: '/figma-icons/icono-code.svg',
  quest: '/figma-icons/icono-quest.svg',
  book: '/figma-icons/icono-book.svg',
  help: '/figma-icons/icono-help.svg',
  search: '/figma-icons/icono-search.svg',
  questPill: '/figma-icons/icono-quest-pill.svg',
  bell: '/figma-icons/icono-bell.svg',
  user: '/figma-icons/icono-user.svg',
  arrowAccess: '/figma-icons/flecha-acceso.svg',
  winDot1: '/figma-icons/control-ventana-1.svg',
  winDot2: '/figma-icons/control-ventana-2.svg',
  winDot3: '/figma-icons/control-ventana-3.svg',
  topic1: '/figma-icons/icono-tema-1.svg',
  topic2: '/figma-icons/icono-tema-2.svg',
  replies: '/figma-icons/icono-respuestas.svg'
};

// ============================================================================
// CONFIGURACIÓN REST V1 DE SUPABASE (SIN APIS DE IA EXTERNAS)
// ============================================================================
const SUPABASE_REST_URL = 'https://sqdsjmhyajuvllgpsucr.supabase.co/rest/v1';
const SUPABASE_AUTH_URL = 'https://sqdsjmhyajuvllgpsucr.supabase.co/auth/v1';
const SUPABASE_ANON_KEY = 'sb_publishable_JRDU0JxNoRIwmUGwpIXVVw_90sbCh2v';
const CORREO_VERIFICACION_ADMIN_2FA = 'fernandobeltran1011@gmail.com';
const STORAGE_DESAFIO_ADMIN_2FA = 'codethics_desafio_admin_2fa_v1';

const obtenerHeadersSupabase = (prefer = 'return=representation') => ({
  apikey: SUPABASE_ANON_KEY,
  Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
  'Content-Type': 'application/json',
  Prefer: prefer
});

// ============================================================================
// MÓDULO CRIPTOGRÁFICO ESTÁNDAR (FIPS 180-4 SHA-256 + STREAM CIPHER CON BLIND INDEX)
// Funciona de forma idéntica en HTTPS (Vercel) y en modo local file:// sin internet.
// - Contraseñas: Hash irreversible con sal aleatoria -> sha256$<salt>$<digest>
// - Cédulas: Cifrado simétrico con IV aleatorio + índice ciego único -> ced_enc_v1$<blind>$<iv>$<cipher>
// ============================================================================
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
]);

function rotr32(n: number, x: number): number {
  return (x >>> n) | (x << (32 - n));
}

function textoAUTF8Bytes(str: string): Uint8Array {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(str);
  }
  const arr: number[] = [];
  for (let i = 0; i < str.length; i++) {
    let c = str.charCodeAt(i);
    if (c < 0x80) arr.push(c);
    else if (c < 0x800) arr.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
    else arr.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
  }
  return new Uint8Array(arr);
}

function utf8BytesATexto(bytes: Uint8Array): string {
  if (typeof TextDecoder !== 'undefined') {
    return new TextDecoder().decode(bytes);
  }
  let out = '';
  for (let i = 0; i < bytes.length; i++) out += String.fromCharCode(bytes[i]);
  return decodeURIComponent(escape(out));
}

function sha256Bytes(mensaje: string): Uint8Array {
  const msgBytes = textoAUTF8Bytes(mensaje);
  const bitLen = msgBytes.length * 8;
  const padLen = (((msgBytes.length + 8) >> 6) + 1) << 6;
  const padded = new Uint8Array(padLen);
  padded.set(msgBytes);
  padded[msgBytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(padLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(padLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  for (let offset = 0; offset < padLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr32(7, w[i - 15]) ^ rotr32(18, w[i - 15]) ^ (w[i - 15] >>> 3);
      const s1 = rotr32(17, w[i - 2]) ^ rotr32(19, w[i - 2]) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = rotr32(6, e) ^ rotr32(11, e) ^ rotr32(25, e);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr32(2, a) ^ rotr32(13, a) ^ rotr32(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  [h0, h1, h2, h3, h4, h5, h6, h7].forEach((val, idx) => {
    outView.setUint32(idx * 4, val, false);
  });
  return out;
}

function bytesAHex(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i++) {
    s += bytes[i].toString(16).padStart(2, '0');
  }
  return s;
}

function sha256Hex(mensaje: string): string {
  return bytesAHex(sha256Bytes(mensaje));
}

function generarTokenHexAleatorio(numBytes = 8): string {
  const arr = new Uint8Array(numBytes);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < numBytes; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  return bytesAHex(arr);
}

function compararTiempoConstante(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

// ============================================================================
// SEGURIDAD 2FA DE ADMINISTRADOR (ENVÍO Y VERIFICACIÓN REAL A fernandobeltran1011@gmail.com)
// ============================================================================
function generarSelloSesionAdmin2FA(correoAdmin: string, tsVerificacion: number, authUid: string): string {
  const base = `codethics_admin_2fa_seal_v1|${String(correoAdmin || '').trim().toLowerCase()}|${tsVerificacion}|${authUid}|${CORREO_VERIFICACION_ADMIN_2FA}`;
  return sha256Hex(base);
}

function tieneSesionAdmin2FAVigente(usuario: any): boolean {
  if (!usuario) return false;
  const rol = String(usuario.rol || 'usuario').toLowerCase();
  if (rol !== 'admin') return true;
  const ts = Number(usuario.verificado_2fa_ts || 0);
  const uid = String(usuario.verificado_2fa_uid || '').trim();
  const sello = String(usuario.sello_2fa || '').trim();
  if (!ts || !uid || !sello) return false;
  // Vigencia máxima de 8 horas por sesión verificada en 2 pasos
  if (Date.now() - ts > 8 * 3600 * 1000) return false;
  const esperado = generarSelloSesionAdmin2FA(usuario.correo || '', ts, uid);
  return compararTiempoConstante(sello, esperado);
}

async function solicitarCodigo2FAAdmin(): Promise<{ enviado: boolean; avisoRateLimit: boolean; mensaje: string }> {
  const redirectUrl =
    typeof window !== 'undefined' && /^https?:/i.test(window.location.origin)
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://codethics-unimar.vercel.app/';

  const resp = await fetch(`${SUPABASE_AUTH_URL}/otp?redirect_to=${encodeURIComponent(redirectUrl)}`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      email: CORREO_VERIFICACION_ADMIN_2FA,
      create_user: true,
      options: {
        emailRedirectTo: redirectUrl
      }
    })
  });

  if (resp.ok) {
    return {
      enviado: true,
      avisoRateLimit: false,
      mensaje: `Se envió un código / enlace de verificación en 2 pasos al correo autorizado ${CORREO_VERIFICACION_ADMIN_2FA}.`
    };
  }

  let textoErr = '';
  try {
    textoErr = await resp.text();
  } catch {}

  if (resp.status === 429 || /rate_limit|security purposes|60 seconds|over_email_send/i.test(textoErr)) {
    return {
      enviado: true,
      avisoRateLimit: true,
      mensaje: `Ya se envió un código recientemente a ${CORREO_VERIFICACION_ADMIN_2FA}. Revisa tu bandeja de entrada (o Spam) e ingresa el código recibido, o espera 60 segundos para reenviar.`
    };
  }

  throw new Error(
    `No fue posible contactar el servidor de verificación por correo (${resp.status}). Se requiere conexión a internet para validar cuentas Admin.`
  );
}

async function verificarCodigoOEnlace2FAAdmin(
  entradaUsuario: string
): Promise<{ valido: boolean; authUid: string; errorMsg?: string }> {
  const limpio = String(entradaUsuario || '').trim();
  if (!limpio) {
    return { valido: false, authUid: '', errorMsg: 'Ingresa el código de 6 dígitos (o pega el enlace de confirmación recibido en el correo).' };
  }

  const headersAuth = {
    apikey: SUPABASE_ANON_KEY,
    'Content-Type': 'application/json'
  };

  // Caso A: Si pegó el enlace de confirmación completo enviado por Supabase Auth ({{ .ConfirmationURL }})
  if (/token(_hash)?=/i.test(limpio) || /^https?:\/\//i.test(limpio)) {
    try {
      const urlParse = new URL(limpio.startsWith('http') ? limpio : `https://dummy.local/?${limpio}`);
      const hashParams = new URLSearchParams((urlParse.hash || '').replace(/^#/, ''));
      const accessTokenDirecto = hashParams.get('access_token') || urlParse.searchParams.get('access_token');
      if (accessTokenDirecto) {
        const respUser = await fetch(`${SUPABASE_AUTH_URL}/user`, {
          method: 'GET',
          headers: {
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${accessTokenDirecto}`
          }
        });
        if (respUser.ok) {
          const userObj = await respUser.json();
          if (String(userObj?.email || '').toLowerCase() === CORREO_VERIFICACION_ADMIN_2FA && userObj?.id) {
            return { valido: true, authUid: String(userObj.id) };
          }
        }
      }

      const tokenExtraido = urlParse.searchParams.get('token_hash') || urlParse.searchParams.get('token') || '';
      const tipoExtraido = urlParse.searchParams.get('type') || 'email';
      if (tokenExtraido) {
        const tiposProbar = Array.from(new Set([tipoExtraido, 'signup', 'magiclink', 'email']));
        for (const tp of tiposProbar) {
          const rVer = await fetch(`${SUPABASE_AUTH_URL}/verify`, {
            method: 'POST',
            headers: headersAuth,
            body: JSON.stringify({ token_hash: tokenExtraido, type: tp })
          });
          if (rVer.ok) {
            const dataVer = await rVer.json();
            const emailVer = String(dataVer?.user?.email || '').toLowerCase();
            if (emailVer === CORREO_VERIFICACION_ADMIN_2FA && dataVer?.user?.id) {
              return { valido: true, authUid: String(dataVer.user.id) };
            }
          }
        }
      }
    } catch {}
    return {
      valido: false,
      authUid: '',
      errorMsg: 'El enlace de verificación pegado ya expiró o no es válido. Solicita un nuevo código.'
    };
  }

  // Caso B: Código numérico OTP de 6 a 8 dígitos ({{ .Token }})
  const codigoCompacto = limpio.replace(/\s+/g, '');
  const tiposOtp = ['email', 'magiclink', 'signup'];
  for (const tipo of tiposOtp) {
    const respVer = await fetch(`${SUPABASE_AUTH_URL}/verify`, {
      method: 'POST',
      headers: headersAuth,
      body: JSON.stringify({
        email: CORREO_VERIFICACION_ADMIN_2FA,
        token: codigoCompacto,
        type: tipo
      })
    });
    if (respVer.ok) {
      const data = await respVer.json();
      const emailConfirmado = String(data?.user?.email || '').toLowerCase();
      if (emailConfirmado === CORREO_VERIFICACION_ADMIN_2FA && data?.user?.id) {
        return { valido: true, authUid: String(data.user.id) };
      }
    }
  }

  return {
    valido: false,
    authUid: '',
    errorMsg: 'Código de verificación inválido o expirado. Verifica los dígitos enviados a fernandobeltran1011@gmail.com.'
  };
}

const extraerDigitosCedula = (valor: any): string => String(valor || '').replace(/\D/g, '');

const formatearCedulaEstandar = (valor: any): string => {
  const limpio = String(valor || '').trim().toUpperCase();
  const prefijoMatch = limpio.match(/^[VEJ]/);
  const prefijo = prefijoMatch ? prefijoMatch[0] : 'V';
  const digitos = extraerDigitosCedula(limpio);
  if (!digitos) return limpio;
  const conPuntos = digitos.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${prefijo}-${conPuntos}`;
};

// Cifra contraseña con sal aleatoria usando SHA-256
const cifrarClaveUsuario = (clavePlana: string, saltPersonalizado?: string): string => {
  const raw = String(clavePlana || '');
  if (raw.startsWith('sha256$')) return raw;
  const salt = saltPersonalizado || generarTokenHexAleatorio(8);
  const digest = sha256Hex(`codethics_pwd_v1|${salt}|${raw}`);
  return `sha256$${salt}$${digest}`;
};

// Verifica contraseña ingresada contra hash almacenado en BD (compatible con legado)
const verificarClaveUsuario = (claveIngresada: string, claveAlmacenada: string): boolean => {
  const almacenada = String(claveAlmacenada || '');
  if (almacenada.startsWith('sha256$')) {
    const partes = almacenada.split('$');
    if (partes.length < 3) return false;
    const salt = partes[1];
    const esperado = partes[2];
    const calculado = sha256Hex(`codethics_pwd_v1|${salt}|${String(claveIngresada || '')}`);
    return compararTiempoConstante(calculado, esperado);
  }
  return almacenada === String(claveIngresada || '');
};

function bytesALetrasAP(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += String.fromCharCode(65 + ((bytes[i] >> 4) & 0x0f));
    out += String.fromCharCode(65 + (bytes[i] & 0x0f));
  }
  return out;
}

function letrasAPABytes(str: string): Uint8Array {
  const len = Math.floor(str.length / 2);
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    const hi = (str.charCodeAt(i * 2) - 65) & 0x0f;
    const lo = (str.charCodeAt(i * 2 + 1) - 65) & 0x0f;
    out[i] = (hi << 4) | lo;
  }
  return out;
}

function calcularBlindTagDecimal18(digitos: string): string {
  const h = sha256Bytes(`codethics_ced_blind_v2|${digitos}`);
  let tag = '';
  for (let i = 0; i < 9; i++) {
    tag += String(h[i] % 100).padStart(2, '0');
  }
  return tag;
}

// Cifra la cédula con IV aleatorio en alfabeto A-P + Blind Index numérico de 18 dígitos (compatible con índice único PostgreSQL)
const cifrarCedulaUsuario = (cedulaPlana: string): string => {
  const raw = String(cedulaPlana || '').trim();
  if (raw.startsWith('ced_enc$')) return raw;
  const normalizada = formatearCedulaEstandar(raw);
  const digitos = extraerDigitosCedula(raw);
  const blindDecimal = calcularBlindTagDecimal18(digitos);
  const ivBytes = new Uint8Array(8);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(ivBytes);
  } else {
    for (let i = 0; i < 8; i++) ivBytes[i] = Math.floor(Math.random() * 256);
  }
  const ivAlpha = bytesALetrasAP(ivBytes);
  const keyStream = sha256Bytes(`codethics_ced_key_v2|${ivAlpha}`);
  const plainBytes = textoAUTF8Bytes(normalizada);
  const cipherBytes = new Uint8Array(plainBytes.length);
  for (let i = 0; i < plainBytes.length; i++) {
    cipherBytes[i] = plainBytes[i] ^ keyStream[i % keyStream.length];
  }
  return `ced_enc$${blindDecimal}$${ivAlpha}$${bytesALetrasAP(cipherBytes)}`;
};

// Descifra la cédula en memoria para mostrarla al propietario o administrador
const descifrarCedulaUsuario = (cedulaAlmacenada: any): string => {
  const raw = String(cedulaAlmacenada || '').trim();
  if (!raw.startsWith('ced_enc$')) {
    return raw ? formatearCedulaEstandar(raw) : '—';
  }
  const partes = raw.split('$');
  if (partes.length < 4) return 'Protegida';
  const ivAlpha = partes[2];
  const cipherAlpha = partes[3];
  try {
    const keyStream = sha256Bytes(`codethics_ced_key_v2|${ivAlpha}`);
    const cipherBytes = letrasAPABytes(cipherAlpha);
    const out = new Uint8Array(cipherBytes.length);
    for (let i = 0; i < cipherBytes.length; i++) {
      out[i] = cipherBytes[i] ^ keyStream[i % keyStream.length];
    }
    return utf8BytesATexto(out);
  } catch {
    return 'Protegida';
  }
};

// Obtiene el índice ciego único de cualquier cédula (cifrada o en texto plano) para validar duplicados
const obtenerIndiceCiegoCedula = (valor: any): string => {
  const raw = String(valor || '').trim();
  if (!raw) return '';
  if (raw.startsWith('ced_enc$')) {
    return raw.split('$')[1] || '';
  }
  const digitos = extraerDigitosCedula(raw);
  if (!digitos) return '';
  return calcularBlindTagDecimal18(digitos);
};

// Enmascara la cédula para la Leaderboard pública protegiendo los datos personales de otros estudiantes
const enmascararCedulaPublica = (cedulaAlmacenada: any, mostrarCompleta = false): string => {
  const legible = descifrarCedulaUsuario(cedulaAlmacenada);
  if (mostrarCompleta) return legible;
  const digitos = extraerDigitosCedula(legible);
  if (digitos.length < 4) return 'V-**.***';
  const prefijo = legible.match(/^[VEJ]/)?.[0] || 'V';
  const ultimos3 = digitos.slice(-3);
  return `${prefijo}-**.***.${ultimos3}`;
};

// ============================================================================
// COMPONENTE CAPTCHA VISUAL ANTI-BOTS PARA REGISTRO SEGURO
// Renderiza glifos distorsionados en <canvas> (ilegibles para bots de scraping DOM)
// junto con campo trampa honeypot y verificación de interacción humana.
// ============================================================================
function CaptchaVerificacionHumana({
  onEstadoCambio,
  semillaReinicio
}: {
  onEstadoCambio: (valido: boolean) => void;
  semillaReinicio: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [codigoSecreto, setCodigoSecreto] = useState('');
  const [respuestaUsuario, setRespuestaUsuario] = useState('');
  const [trampaBot, setTrampaBot] = useState('');

  const generarNuevoDesafio = () => {
    const alfabeto = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const bytes = new Uint8Array(6);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < 6; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    let nuevo = '';
    for (let i = 0; i < 6; i++) {
      nuevo += alfabeto[bytes[i] % alfabeto.length];
    }
    setCodigoSecreto(nuevo);
    setRespuestaUsuario('');
    onEstadoCambio(false);
  };

  useEffect(() => {
    generarNuevoDesafio();
  }, [semillaReinicio]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !codigoSecreto) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#f0eeff');
    grad.addColorStop(0.55, '#f6f7fb');
    grad.addColorStop(1, '#eaf5c8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Curvas de interferencia anti-OCR
    const coloresLineas = ['rgba(81, 70, 229, 0.28)', 'rgba(32, 27, 85, 0.22)', 'rgba(70, 95, 35, 0.25)'];
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.strokeStyle = coloresLineas[i % coloresLineas.length];
      ctx.lineWidth = 1.4;
      ctx.moveTo(Math.random() * 30, Math.random() * h);
      ctx.bezierCurveTo(
        w * 0.33,
        Math.random() * h,
        w * 0.66,
        Math.random() * h,
        w - Math.random() * 20,
        Math.random() * h
      );
      ctx.stroke();
    }

    // Puntos de ruido visual
    for (let i = 0; i < 34; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(81, 70, 229, 0.25)' : 'rgba(23, 29, 53, 0.22)';
      ctx.beginPath();
      ctx.arc(Math.random() * w, Math.random() * h, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glifos rotados individualmente
    const paletaGlifos = ['#201b55', '#5146e5', '#233511', '#171d35', '#4338ca', '#3b521d'];
    for (let i = 0; i < codigoSecreto.length; i++) {
      const ch = codigoSecreto[i];
      ctx.save();
      const x = 22 + i * 29 + (Math.random() * 4 - 2);
      const y = 35 + (Math.random() * 6 - 3);
      const angulo = (Math.random() - 0.5) * 0.44;
      ctx.translate(x, y);
      ctx.rotate(angulo);
      ctx.font = `800 ${21 + Math.floor(Math.random() * 3)}px "JetBrains Mono", Consolas, monospace`;
      ctx.fillStyle = paletaGlifos[i % paletaGlifos.length];
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    }
  }, [codigoSecreto]);

  const manejarCambioTexto = (val: string) => {
    const limpio = val.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    setRespuestaUsuario(limpio);
    const coincide = Boolean(codigoSecreto && limpio === codigoSecreto && trampaBot === '');
    onEstadoCambio(coincide);
  };

  const verificado = Boolean(codigoSecreto && respuestaUsuario === codigoSecreto && trampaBot === '');

  return (
    <div
      style={{
        backgroundColor: '#fafafd',
        border: verificado ? '1.5px solid #465f23' : '1px solid #e7e9f2',
        borderRadius: '12px',
        padding: '0.85rem 0.95rem',
        marginBottom: '0.95rem'
      }}
    >
      {/* Campo trampa invisible (Honeypot) contra bots automáticos */}
      <div style={{ position: 'absolute', left: '-9999px', opacity: 0, pointerEvents: 'none' }} aria-hidden="true">
        <label>
          No llenar este campo
          <input
            type="text"
            name="website_bot_trap"
            tabIndex={-1}
            autoComplete="off"
            value={trampaBot}
            onChange={(e) => {
              setTrampaBot(e.target.value);
              onEstadoCambio(false);
            }}
          />
        </label>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.5rem',
          marginBottom: '0.55rem',
          flexWrap: 'wrap'
        }}
      >
        <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#171d35' }}>
          🛡️ Verificación Anti-Bots (CAPTCHA)
        </span>
        <button
          type="button"
          onClick={generarNuevoDesafio}
          style={{
            background: '#f0eeff',
            color: '#5146e5',
            border: 'none',
            borderRadius: '6px',
            padding: '3px 9px',
            fontSize: '0.72rem',
            fontWeight: 600,
            cursor: 'pointer'
          }}
        >
          ↻ Generar otro código
        </button>
      </div>

      <div className="nexo-captcha-row" style={{ display: 'flex', gap: '0.65rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <canvas
          ref={canvasRef}
          width={200}
          height={52}
          style={{
            borderRadius: '8px',
            border: '1px solid #d9d6ff',
            flexShrink: 0,
            maxWidth: '100%',
            height: 'auto',
            userSelect: 'none'
          }}
        />
        <div style={{ flex: '1 1 160px', minWidth: 0 }}>
          <input
            className="input"
            type="text"
            value={respuestaUsuario}
            onChange={(e) => manejarCambioTexto(e.target.value)}
            placeholder="Escribe los 6 caracteres"
            maxLength={6}
            autoComplete="off"
            required
            style={{
              height: '2.55rem',
              fontFamily: '"JetBrains Mono", Consolas, monospace',
              letterSpacing: '2px',
              fontWeight: 700,
              textTransform: 'uppercase'
            }}
          />
        </div>
      </div>

      <p
        style={{
          margin: '0.45rem 0 0 0',
          fontSize: '0.73rem',
          fontWeight: 600,
          color: verificado ? '#3b521d' : '#6a7187'
        }}
      >
        {verificado
          ? '✓ Verificación humana completada correctamente.'
          : 'Ingresa los caracteres de la imagen para proteger el registro contra bots.'}
      </p>
    </div>
  );
}

// ============================================================================
// GLOSARIO ESTÁTICO LOCAL DE SINTAXIS FLUTTER / DART (BOTÓN "!", CERO IA EXTERNA)
// ============================================================================
const GLOSARIO_SINTAXIS_LOCAL = [
  { t: 'Row', re: /\bRow\b/, r: 'fila', f: 'Acomoda elementos en horizontal.' },
  { t: 'Column', re: /\bColumn\b/, r: 'columna', f: 'Apila elementos en vertical.' },
  { t: 'Expanded', re: /\bExpanded\b/, r: 'expandido', f: 'Ajusta el hijo al espacio disponible sin desbordar.' },
  { t: 'Flexible', re: /\bFlexible\b/, r: 'flexible', f: 'Adapta el tamaño del hijo según su contenido.' },
  { t: 'overflow / ellipsis', re: /RenderFlex|overflowed|ellipsis/i, r: 'recorte', f: 'Corta el texto largo con "..." si falta espacio.' },
  { t: 'Scaffold', re: /\bScaffold\b/, r: 'lienzo base', f: 'Estructura principal de pantalla en Material.' },
  { t: 'Container / SizedBox', re: /\b(Container|SizedBox|Padding)\b/, r: 'caja / margen', f: 'Define dimensiones, relleno o separación.' },
  { t: 'BoxDecoration', re: /BoxDecoration/, r: 'decoración', f: 'Aplica bordes redondeados, sombras y color.' },
  { t: 'const / final', re: /\b(const|final)\b/, r: 'inmutable', f: 'Optimiza redibujados y fija referencias.' },
  { t: 'StatelessWidget', re: /StatelessWidget/, r: 'sin estado', f: 'Componente cuya interfaz solo depende de sus props.' },
  { t: 'StatefulWidget', re: /StatefulWidget|extends State</, r: 'con estado', f: 'Componente interactivo con memoria interna.' },
  { t: 'setState()', re: /setState/, r: 'actualizar UI', f: 'Notifica cambios de datos para redibujar la vista.' },
  { t: 'initState()', re: /initState/, r: 'inicio único', f: 'Inicializa datos una sola vez antes del primer build.' },
  { t: 'dispose()', re: /dispose/, r: 'limpieza RAM', f: 'Libera controladores y listeners al cerrar la vista.' },
  { t: 'TextEditingController', re: /TextEditingController/, r: 'controlador', f: 'Captura y controla el texto de un TextField.' },
  { t: 'ListView.builder', re: /ListView|itemBuilder|itemCount/, r: 'lista perezosa', f: 'Renderiza listas largas con scroll reciclando memoria.' },
  { t: 'async / await / mounted', re: /\b(async|await|Future|mounted)\b/, r: 'asincronía', f: 'Espera procesos y verifica que la vista siga activa.' },
  { t: 'Null Safety (?? vs !)', re: /\?\?|String\?|Null Safety|!/i, r: 'seguridad nula', f: 'Usa ?? para valores de respaldo seguros en vez de !.' },
  { t: 'sqflite / whereArgs', re: /sqflite|SQLite|rawQuery|db\.query|whereArgs/i, r: 'SQL parametrizado', f: 'Filtra con "?" y whereArgs evitando inyección SQL.' }
];

function BotonGlosarioSintaxis({ texto, id }: { texto: string; id?: string }) {
  const [abierto, setAbierto] = useState(false);
  const contRef = useRef<HTMLDivElement | null>(null);
  const entradas = GLOSARIO_SINTAXIS_LOCAL.filter((e) => e.re.test(String(texto || ''))).slice(0, 3);

  useEffect(() => {
    if (!abierto) return undefined;
    const cerrar = (ev: MouseEvent) => {
      if (contRef.current && !contRef.current.contains(ev.target as Node)) setAbierto(false);
    };
    document.addEventListener('mousedown', cerrar);
    return () => document.removeEventListener('mousedown', cerrar);
  }, [abierto]);

  if (entradas.length === 0) return null;

  return (
    <div ref={contRef} style={{ position: 'absolute', top: '14px', right: '14px', zIndex: abierto ? 85 : 6 }}>
      <button
        id={id}
        type="button"
        title="Glosario rápido de sintaxis (!)"
        aria-label="Glosario rápido"
        onClick={() => setAbierto(!abierto)}
        style={{
          width: '24px',
          height: '24px',
          borderRadius: '50%',
          border: '1px solid #d9d6ff',
          backgroundColor: abierto ? '#5146e5' : '#f0eeff',
          color: abierto ? '#ffffff' : '#5146e5',
          fontWeight: 800,
          fontSize: '0.75rem',
          lineHeight: 1,
          cursor: 'pointer',
          padding: 0,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        !
      </button>
      {abierto && (
        <div
          style={{
            position: 'absolute',
            top: '30px',
            right: 0,
            width: 'min(270px, 78vw)',
            backgroundColor: '#201b55',
            color: '#FFFFFF',
            border: '1px solid #4b4478',
            borderRadius: '10px',
            padding: '0.6rem 0.75rem',
            boxShadow: '0 12px 28px rgba(23, 29, 53, 0.35)',
            textAlign: 'left'
          }}
        >
          {entradas.map((e, idx) => (
            <div
              key={e.t}
              style={{
                borderTop: idx === 0 ? 'none' : '1px solid rgba(198, 185, 255, 0.2)',
                padding: idx === 0 ? '0 0 0.38rem 0' : '0.38rem 0',
                fontSize: '0.75rem',
                lineHeight: 1.38,
                color: '#FFFFFF'
              }}
            >
              <strong style={{ color: '#caef76' }}>{e.t}</strong>{' '}
              <span style={{ color: '#d9d6ff' }}>({e.r}):</span> {e.f}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// BANCOS BASE GESTIONADOS POR EL DOCENTE (EJEMPLOS Y QUESTS SIN IA)
// El profesor puede agregar, editar y eliminar tanto Ejemplos como Quests en vivo.
// ============================================================================
const EJEMPLOS_BASE_DOCENTE = [
  {
    id: 'ej-01',
    orden: 1,
    nivel: 'Básico',
    tiempoEstimado: '15 min',
    unidad: 'Flutter Básico · Filas y Restricciones',
    titulo: 'Evitar el desbordamiento visual (RenderFlex overflow) en un Row',
    contexto:
      'Cuando se coloca un ícono junto a un texto dinámico largo dentro de un widget Row sin limitar su ancho, el texto sobrepasa el borde derecho de la pantalla.',
    codigoRiesgosoIA: `Row(
  children: [
    const Text('Materia: '),
    // Error común: el texto largo desborda la fila en pantallas móviles
    Text(nombreCompletoDeLaMateria),
  ],
)`,
    codigoEticoAuditado: `Row(
  children: [
    const Text('Materia: '),
    // Solución correcta: Expanded adapta el texto al ancho restante
    Expanded(
      child: Text(
        nombreCompletoDeLaMateria,
        overflow: TextOverflow.ellipsis,
      ),
    ),
  ],
)`,
    preguntaGuia:
      '¿Qué widget de Flutter permite que un Text dentro de un Row ocupe únicamente el espacio restante sin desbordar la pantalla?',
    opcionesGuia: [
      {
        id: 'a',
        texto: 'El widget Expanded (o Flexible), que ajusta el hijo al ancho disponible del Row.',
        esCorrecta: true,
        retroalimentacion: 'Correcto. Expanded reparte el espacio restante del Row y evita el error RenderFlex overflowed.'
      },
      {
        id: 'b',
        texto: 'Anidar tres widgets Row seguidos sin restricciones de ancho.',
        esCorrecta: false,
        retroalimentacion: 'Incorrecto. Anidar Rows sin límite mantiene exactamente el mismo desbordamiento.'
      }
    ],
    bloquesDesordenados: [
      { id: 'b1', etiqueta: 'BLOQUE A', fragmento: 'Crear el widget contenedor Row(children: [...]).' },
      { id: 'b_trampa', etiqueta: 'DISTRACTOR', fragmento: '[INCORRECTO] Colocar Text(nombreCompletoDeLaMateria) suelto sin límite de ancho.' },
      { id: 'b2', etiqueta: 'BLOQUE B', fragmento: 'Envolver el texto dinámico dentro de un widget Expanded.' },
      { id: 'b3', etiqueta: 'BLOQUE C', fragmento: 'Configurar overflow: TextOverflow.ellipsis en el Text hijo.' }
    ],
    ordenCorrecto: ['b1', 'b2', 'b3'],
    corridaEnFrio: [
      { paso: '1', entrada: 'Ancho de pantalla = 360px', estado: 'Row mide 360px', salida: 'El texto fijo "Materia: " ocupa 70px.' },
      { paso: '2', entrada: 'Cálculo de Expanded', estado: 'Espacio restante = 290px', salida: 'Expanded asigna máximo 290px al Text.' },
      { paso: '3', entrada: 'Renderizado en UI', estado: 'Sin desbordamiento', salida: 'El texto se ajusta limpiamente en una línea.' }
    ]
  },
  {
    id: 'ej-02',
    orden: 2,
    nivel: 'Básico',
    tiempoEstimado: '20 min',
    unidad: 'Ciclo de Vida · StatefulWidget',
    titulo: 'Uso correcto de initState() y setState() sin bloquear build()',
    contexto:
      'Invocar setState() directamente dentro del método build() provoca que Flutter vuelva a ejecutar build() en un ciclo infinito.',
    codigoRiesgosoIA: `class _VistaContadorState extends State<VistaContador> {
  int contador = 0;

  @override
  Widget build(BuildContext context) {
    // Error grave: disparar setState() dentro de build() congela la interfaz
    setState(() { contador = 10; });
    return Text('Valor: $contador');
  }
}`,
    codigoEticoAuditado: `class _VistaContadorState extends State<VistaContador> {
  int _contador = 0;

  @override
  void initState() {
    super.initState();
    _contador = 10; // Inicialización única antes del primer renderizado
  }

  @override
  Widget build(BuildContext context) {
    return Text('Valor: $_contador');
  }
}`,
    preguntaGuia: '¿Dónde debe asignarse el valor inicial de una variable de estado en un StatefulWidget?',
    opcionesGuia: [
      {
        id: 'a',
        texto: 'Al declarar la propiedad o dentro de initState(), que se ejecuta una única vez.',
        esCorrecta: true,
        retroalimentacion: 'Exacto. initState() prepara el estado inicial sin provocar reconstrucciones infinitas.'
      },
      {
        id: 'b',
        texto: 'Llamando a setState() en la primera línea del método build().',
        esCorrecta: false,
        retroalimentacion: 'Incorrecto. Llamar a setState() dentro de build() congela el hilo de interfaz.'
      }
    ],
    bloquesDesordenados: [
      { id: 'b2', etiqueta: 'BLOQUE B', fragmento: 'Sobrescribir @override void initState() y asignar _contador = 10.' },
      { id: 'b_trampa', etiqueta: 'DISTRACTOR', fragmento: '[INCORRECTO] Ejecutar setState() directamente dentro de build().' },
      { id: 'b1', etiqueta: 'BLOQUE A', fragmento: 'Declarar int _contador = 0; dentro de la clase State.' },
      { id: 'b3', etiqueta: 'BLOQUE C', fragmento: 'Retornar Text("Valor: $_contador") limpiamente en build().' }
    ],
    ordenCorrecto: ['b1', 'b2', 'b3'],
    corridaEnFrio: [
      { paso: '1', entrada: 'Creación del State', estado: '_contador = 0', salida: 'Se reserva memoria inicial del estado.' },
      { paso: '2', entrada: 'Ejecución de initState()', estado: '_contador = 10', salida: 'Se asigna el valor inicial una sola vez.' },
      { paso: '3', entrada: 'Ejecución de build()', estado: 'UI estable', salida: 'Se dibuja "Valor: 10" sin bucles.' }
    ]
  },
  {
    id: 'ej-03',
    orden: 3,
    nivel: 'Básico',
    tiempoEstimado: '15 min',
    unidad: 'Dart 3 · Sound Null Safety',
    titulo: 'Lectura segura de mapas con (??) en lugar del operador forzado (!)',
    contexto:
      'Al leer campos opcionales de un Map o JSON, usar el operador (!) lanza una excepción inmediata si el dato llega nulo.',
    codigoRiesgosoIA: `Widget mostrarSeccion(Map<String, dynamic> datos) {
  // Error en ejecución si 'seccion' viene null
  final String seccion = datos['seccion']!;
  return Text('Sección: $seccion');
}`,
    codigoEticoAuditado: `Widget mostrarSeccion(Map<String, dynamic> datos) {
  // Lectura segura con casteo anulable y valor por defecto ??
  final String seccion = (datos['seccion'] as String?) ?? 'Por asignar';
  return Text('Sección: $seccion');
}`,
    preguntaGuia: '¿Qué operador de Dart entrega un valor de respaldo seguro cuando una expresión puede ser null?',
    opcionesGuia: [
      {
        id: 'a',
        texto: 'El operador de coalescencia nula (??) junto con tipos anulables (String?).',
        esCorrecta: true,
        retroalimentacion: 'Correcto. Si el lado izquierdo es null, Dart asigna automáticamente el texto de respaldo.'
      },
      {
        id: 'b',
        texto: 'El operador (!) colocado al final de cualquier mapa.',
        esCorrecta: false,
        retroalimentacion: 'Incorrecto. El operador (!) produce "Null check operator used on a null value" si el valor es nulo.'
      }
    ],
    bloquesDesordenados: [
      { id: 'b1', etiqueta: 'BLOQUE A', fragmento: 'Recibir Map<String, dynamic> datos en la función.' },
      { id: 'b_trampa', etiqueta: 'DISTRACTOR', fragmento: '[INCORRECTO] Forzar datos["seccion"]! sin comprobar nulidad.' },
      { id: 'b2', etiqueta: 'BLOQUE B', fragmento: 'Convertir el campo como tipo anulable (datos["seccion"] as String?).' },
      { id: 'b3', etiqueta: 'BLOQUE C', fragmento: 'Aplicar ?? "Por asignar" y mostrar el resultado en Text.' }
    ],
    ordenCorrecto: ['b1', 'b2', 'b3'],
    corridaEnFrio: [
      { paso: '1', entrada: 'datos = {"seccion": null}', estado: 'Lectura de clave', salida: 'El casteo as String? evalúa a null.' },
      { paso: '2', entrada: 'Operador ??', estado: 'null ?? "Por asignar"', salida: 'La variable recibe "Por asignar".' },
      { paso: '3', entrada: 'Renderizado Text', estado: 'Sin excepciones', salida: 'Muestra "Sección: Por asignar".' }
    ]
  },
  {
    id: 'ej-04',
    orden: 4,
    nivel: 'Intermedio',
    tiempoEstimado: '20 min',
    unidad: 'Formularios · Gestión de Memoria',
    titulo: 'Liberación de TextEditingController en el método dispose()',
    contexto:
      'Todo TextEditingController instanciado en un StatefulWidget debe liberarse en dispose() para evitar fugas de memoria al cerrar la vista.',
    codigoRiesgosoIA: `class _LoginVistaState extends State<LoginVista> {
  final correoCtrl = TextEditingController();
  // Falta dispose(): el controlador permanece en RAM al salir
  @override
  Widget build(BuildContext context) {
    return TextField(controller: correoCtrl);
  }
}`,
    codigoEticoAuditado: `class _LoginVistaState extends State<LoginVista> {
  final _correoCtrl = TextEditingController();

  @override
  void dispose() {
    _correoCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return TextField(controller: _correoCtrl);
  }
}`,
    preguntaGuia: '¿Qué método del ciclo de vida debe sobrescribirse para liberar un TextEditingController?',
    opcionesGuia: [
      {
        id: 'a',
        texto: 'El método dispose(), llamando a _correoCtrl.dispose() antes de super.dispose().',
        esCorrecta: true,
        retroalimentacion: 'Correcto. Así liberas los recursos nativos del controlador al desmontar la pantalla.'
      },
      {
        id: 'b',
        texto: 'El método build(), creando un controlador nuevo en cada redibujado.',
        esCorrecta: false,
        retroalimentacion: 'Incorrecto. Instanciarlo en build() reinicia el campo de texto constantemente.'
      }
    ],
    bloquesDesordenados: [
      { id: 'b1', etiqueta: 'BLOQUE A', fragmento: 'Declarar final _correoCtrl = TextEditingController(); en la clase State.' },
      { id: 'b2', etiqueta: 'BLOQUE B', fragmento: 'Vincular controller: _correoCtrl en el widget TextField.' },
      { id: 'b_trampa', etiqueta: 'DISTRACTOR', fragmento: '[INCORRECTO] Omitir dispose() dejando el listener activo en memoria.' },
      { id: 'b3', etiqueta: 'BLOQUE C', fragmento: 'Sobrescribir @override void dispose() invocando _correoCtrl.dispose().' }
    ],
    ordenCorrecto: ['b1', 'b2', 'b3'],
    corridaEnFrio: [
      { paso: '1', entrada: 'Apertura de vista', estado: '_correoCtrl activo', salida: 'El TextField escucha la entrada del teclado.' },
      { paso: '2', entrada: 'Navegación atrás', estado: 'Se invoca dispose()', salida: 'Se cierra _correoCtrl sin dejar fugas.' },
      { paso: '3', entrada: ' Árbol desmontado', estado: 'RAM liberada', salida: 'La aplicación conserva fluidez.' }
    ]
  },
  {
    id: 'ej-05',
    orden: 5,
    nivel: 'Intermedio',
    tiempoEstimado: '25 min',
    unidad: 'Bases de Datos · Consultas Seguras',
    titulo: 'Consultas SQL parametrizadas con whereArgs en sqflite',
    contexto:
      'Concatenar entradas del usuario directamente con "$" dentro de una sentencia SQL abre la puerta a errores por comillas e inyección SQL.',
    codigoRiesgosoIA: `Future<List<Map<String, dynamic>>> buscarPorCedula(Database db, String cedula) {
  // Vulnerable a inyección SQL si 'cedula' contiene comillas u operadores
  return db.rawQuery("SELECT * FROM estudiantes WHERE cedula = '$cedula'");
}`,
    codigoEticoAuditado: `Future<List<Map<String, dynamic>>> buscarPorCedula(Database db, String cedula) {
  // Consulta parametrizada segura con marcador ? y whereArgs
  return db.query(
    'estudiantes',
    where: 'cedula = ?',
    whereArgs: [cedula],
  );
}`,
    preguntaGuia: '¿Cómo se filtran registros de forma segura en sqflite evitando inyección SQL?',
    opcionesGuia: [
      {
        id: 'a',
        texto: 'Usando marcadores "?" en la cláusula where y pasando los valores en whereArgs.',
        esCorrecta: true,
        retroalimentacion: 'Excelente. El motor SQLite escapa y separa los datos de la instrucción SQL.'
      },
      {
        id: 'b',
        texto: 'Concatenando el texto del TextField directamente dentro de rawQuery con $.',
        esCorrecta: false,
        retroalimentacion: 'Incorrecto. La interpolación directa permite alterar la lógica de la consulta.'
      }
    ],
    bloquesDesordenados: [
      { id: 'b1', etiqueta: 'BLOQUE A', fragmento: 'Invocar db.query("estudiantes", ...) sobre la instancia de base de datos.' },
      { id: 'b_trampa', etiqueta: 'DISTRACTOR', fragmento: '[INCORRECTO] Concatenar variables del usuario con $ dentro de rawQuery.' },
      { id: 'b2', etiqueta: 'BLOQUE B', fragmento: 'Definir la condición parametrizada where: "cedula = ?".' },
      { id: 'b3', etiqueta: 'BLOQUE C', fragmento: 'Enviar los parámetros separados en la lista whereArgs: [cedula].' }
    ],
    ordenCorrecto: ['b1', 'b2', 'b3'],
    corridaEnFrio: [
      { paso: '1', entrada: 'cedula = "V-29.412.880"', estado: 'Preparación SQL', salida: 'SQLite compila SELECT ... WHERE cedula = ?.' },
      { paso: '2', entrada: ' enlace whereArgs', estado: 'Parámetro escapado', salida: 'El valor se vincula como literal puro.' },
      { paso: '3', entrada: 'Retorno de filas', estado: 'Consulta segura', salida: 'Devuelve únicamente el registro coincidente.' }
    ]
  }
];

const QUESTS_BASE_DOCENTE = [
  {
    id: 'quest-doc-01',
    orden: 1,
    nivel: 'Básico · Widgets y Espaciado',
    puntos: 150,
    titulo: 'Separación eficiente entre widgets con SizedBox',
    escenario:
      'Necesitas agregar 16 píxeles de separación vertical entre un título y un botón dentro de un Column sin decoración ni color.',
    codigoInspeccion: `Column(
  children: [
    const Text('Programación III'),
    Container(height: 16), // Regla de estilo: sized_box_for_whitespace
    ElevatedButton(onPressed: () {}, child: const Text('Continuar')),
  ],
)`,
    pista: 'Existe un widget ligero con constructor const diseñado específicamente para cajas de espacio fijo.',
    pregunta: '¿Por qué widget recomienda reemplazarlo la guía oficial de estilo de Flutter?',
    opciones: [
      { id: 'a', texto: 'const SizedBox(height: 16)', correcta: true },
      { id: 'b', texto: 'Scaffold(body: Container(height: 16))', correcta: false },
      { id: 'c', texto: 'ListView(children: [Container(height: 16)])', correcta: false }
    ],
    explicacion:
      '¡Correcto (+150 pts)! const SizedBox(height: 16) es más ligero e inmutable que un Container vacío.'
  },
  {
    id: 'quest-doc-02',
    orden: 2,
    nivel: 'Básico · Formularios en Flutter',
    puntos: 150,
    titulo: 'Validación segura de entradas con Form y GlobalKey<FormState>',
    escenario:
      'Definiste la función validator en cada TextFormField, pero al presionar el botón Guardar necesitas comprobar que todos los campos sean válidos antes de enviar.',
    codigoInspeccion: `final _formKey = GlobalKey<FormState>();
// Dentro del onPressed del botón Guardar:
// ¿Cómo verificas que todos los campos cumplen sus reglas?`,
    pista: 'Accede a currentState del GlobalKey y ejecuta su método booleano de validación.',
    pregunta: '¿Cuál es la condición correcta antes de procesar los datos del formulario?',
    opciones: [
      { id: 'a', texto: 'Llamar a _formKey.dispose() antes de leer los campos.', correcta: false },
      { id: 'b', texto: 'if (_formKey.currentState?.validate() ?? false) { ... }', correcta: true },
      { id: 'c', texto: 'Eliminar el widget Form padre para que valide automático.', correcta: false }
    ],
    explicacion:
      '¡Excelente (+150 pts)! _formKey.currentState?.validate() ejecuta todos los validadores y retorna true solo si todos aprueban.'
  },
  {
    id: 'quest-doc-03',
    orden: 3,
    nivel: 'Intermedio · Listas y Rendimiento',
    puntos: 150,
    titulo: 'Renderizado eficiente de colecciones largas con ListView.builder',
    escenario:
      'Debes mostrar en pantalla una lista de 120 estudiantes provenientes de la base de datos asegurando desplazamiento fluido y bajo consumo de RAM.',
    codigoInspeccion: `// Tienes: final List<Estudiante> alumnos; (120 registros)
// Si usas Column(children: alumnos.map(...).toList()) desborda la pantalla.`,
    pista: 'Utiliza el constructor con scroll perezoso que solo instancia los elementos visibles en el viewport.',
    pregunta: '¿Qué estructura es la adecuada para renderizar esta lista en Flutter?',
    opciones: [
      { id: 'a', texto: 'Repetir 120 widgets Row estáticos dentro de un Stack.', correcta: false },
      { id: 'b', texto: ' envolver el Column en un widget Icon.', correcta: false },
      { id: 'c', texto: 'Usar ListView.builder con itemCount e itemBuilder.', correcta: true }
    ],
    explicacion:
      '¡Muy bien (+150 pts)! ListView.builder recicla los elementos conforme el usuario hace scroll y evita desbordamientos.'
  },
  {
    id: 'quest-doc-04',
    orden: 4,
    nivel: 'Bases de Datos · SQLite Seguro',
    puntos: 150,
    titulo: 'Prevención de inyección SQL en consultas locales con sqflite',
    escenario:
      'Al consultar las calificaciones de un estudiante por correo electrónico en SQLite, debes asegurarte de parametrizar el valor recibido.',
    codigoInspeccion: `// Consulta insegura:
// await db.rawQuery("SELECT * FROM notas WHERE correo = '$correoInput'");`,
    pista: 'Combina el marcador de posición "?" con la propiedad whereArgs de db.query.',
    pregunta: '¿Cuál de las siguientes instrucciones realiza la consulta de forma segura?',
    opciones: [
      {
        id: 'a',
        texto: "await db.query('notas', where: 'correo = ?', whereArgs: [correoInput]);",
        correcta: true
      },
      {
        id: 'b',
        texto: "await db.rawQuery('SELECT * FROM notas WHERE correo = ' + correoInput);",
        correcta: false
      },
      {
        id: 'c',
        texto: 'Guardar la sentencia SQL sin ejecutar dentro de un Text.',
        correcta: false
      }
    ],
    explicacion:
      '¡Correcto (+150 pts)! Usar "?" junto con whereArgs separa la instrucción SQL de los datos ingresados por el usuario.'
  }
];

const TEMATICAS_FORO = [
  {
    id: 'estructura_prompts',
    numero: '01',
    titulo: 'Arquitectura y Widgets en Flutter',
    descripcion: 'Dudas sobre diseño de pantallas, Row, Column, Expanded y organización de proyectos.'
  },
  {
    id: 'ia_tareas_especificas',
    numero: '02',
    titulo: 'Estado y Ciclo de Vida',
    descripcion: 'Consultas sobre StatefulWidget, initState(), setState(), formularios y dispose().'
  },
  {
    id: 'errores_ia',
    numero: '03',
    titulo: 'Depuración y Null Safety en Dart',
    descripcion: 'Solución colaborativa a errores de compilación, tipos anulables y asincronía.'
  },
  {
    id: 'forma_usarlas',
    numero: '04',
    titulo: 'Bases de Datos y SQLite',
    descripcion: 'Modelado relacional, consultas parametrizadas con whereArgs y persistencia.'
  }
];

const MENSAJES_INICIALES_FORO: Record<string, any[]> = {
  estructura_prompts: [
    {
      id: 'm-101',
      autor: 'Carlos Mendoza',
      rol: 'Estudiante de Programación III',
      hora: '10:15 AM',
      esPropio: false,
      mensaje:
        'Compañeros, recuerden siempre envolver los Text dinámicos con Expanded dentro de un Row para evitar el clásico error de RenderFlex overflow.',
      codigo: `Row(
  children: [
    const Icon(Icons.book_outlined),
    const SizedBox(width: 8),
    Expanded(child: Text(tituloMateria, overflow: TextOverflow.ellipsis)),
  ],
)`,
      notaAdministrada: 'Recomendación verificada para las entregas de interfaces responsivas.',
      respuestas: [
        {
          id: 'r-101',
          autor: 'Mariana Gómez',
          hora: '10:22 AM',
          texto: 'Excelente aporte. También funciona genial combinarlo con maxLines: 2.',
          codigo: ''
        }
      ]
    }
  ],
  ia_tareas_especificas: [
    {
      id: 'm-201',
      autor: 'Luis Rodríguez',
      rol: 'Estudiante de Programación III',
      hora: '11:05 AM',
      esPropio: false,
      mensaje:
        'Para validar todos los TextFormField de una sola vez, recuerden asociar un GlobalKey<FormState> al widget Form padre.',
      codigo: `if (_formKey.currentState?.validate() ?? false) {
  guardarRegistro();
}`,
      notaAdministrada: '',
      respuestas: []
    }
  ],
  errores_ia: [
    {
      id: 'm-301',
      autor: 'Valentina Salazar',
      rol: 'Estudiante de Programación III',
      hora: '01:40 PM',
      esPropio: false,
      mensaje:
        'Después de cualquier operación con await antes de mostrar un SnackBar o usar Navigator, agreguen la verificación de mounted.',
      codigo: `await guardarDatos();
if (!mounted) return;
ScaffoldMessenger.of(context).showSnackBar(
  const SnackBar(content: Text('Guardado exitoso')),
);`,
      notaAdministrada: '',
      respuestas: []
    }
  ],
  forma_usarlas: [
    {
      id: 'm-401',
      autor: 'Gabriel Narváez',
      rol: 'Estudiante de Programación III',
      hora: '03:10 PM',
      esPropio: false,
      mensaje:
        'En las consultas con sqflite usen siempre signos de interrogación (?) y whereArgs para evitar errores con comillas e inyecciones.',
      codigo: `await db.query('notas', where: 'cedula = ?', whereArgs: [cedula]);`,
      notaAdministrada: 'Criterio indispensable en la rúbrica de base de datos.',
      respuestas: []
    }
  ]
};

const LEADERBOARD_ESTUDIANTES_BASE = [
  { id: 'est-1', nombre: 'Mariana Gómez', cedula: 'V-29.412.880', racha: 4, aportes: '4 Quests + 4 Ejemplos', puntos: 680, esUsuarioActual: false },
  { id: 'est-2', nombre: 'Carlos Mendoza', cedula: 'V-28.910.340', racha: 3, aportes: '4 Quests + 2 Ejemplos', puntos: 580, esUsuarioActual: false },
  { id: 'est-3', nombre: 'Valentina Salazar', cedula: 'V-30.105.410', racha: 2, aportes: '3 Quests + 2 Ejemplos', puntos: 460, esUsuarioActual: false },
  { id: 'est-4', nombre: 'Luis Rodríguez', cedula: 'V-29.772.190', racha: 2, aportes: '2 Quests + 2 Ejemplos', puntos: 320, esUsuarioActual: false },
  { id: 'est-5', nombre: 'Gabriel Narváez', cedula: 'V-30.440.915', racha: 1, aportes: '1 Quest + 1 Ejemplo', puntos: 150, esUsuarioActual: false }
];

// Configuración declarativa en JSON para animar las transiciones direccionales entre apartados (Sin Noticias)
const TRANSICIONES_APARTADOS_JSON: Record<string, { id: string; orden: number; miga: string }> = {
  principal: { id: 'principal', orden: 0, miga: 'Inicio' },
  foro: { id: 'foro', orden: 1, miga: 'Foro estudiantil' },
  ejemplos: { id: 'ejemplos', orden: 2, miga: 'Ejemplos' },
  quests: { id: 'quests', orden: 3, miga: 'Quests' },
  admin_bd: { id: 'admin_bd', orden: 4, miga: 'Base de datos' }
};

const obtenerFechaCaracasYYYYMMDD = (offsetDias = 0): string => {
  const fecha = new Date(Date.now() + offsetDias * 86400000);
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Caracas',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(fecha);
  const y = partes.find((p) => p.type === 'year')?.value || '2026';
  const m = partes.find((p) => p.type === 'month')?.value || '01';
  const d = partes.find((p) => p.type === 'day')?.value || '01';
  return `${y}-${m}-${d}`;
};

function IconoEngranajeSVG({ size = 18, color = '#FFFFFF' }: { size?: number; color?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{
        display: 'block',
        flexShrink: 0,
        width: `${size}px`,
        height: `${size}px`,
        maxWidth: 'none'
      }}
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}

function calcularPuntosEjemplosMap(mapa: Record<string, any> | null | undefined): number {
  if (!mapa || typeof mapa !== 'object') return 0;
  return Object.values(mapa).reduce((acc: number, val: any) => {
    if (typeof val === 'number' && val > 0) return acc + val;
    if (val) return acc + 50;
    return acc;
  }, 0);
}

// Normalizadores de filas provenientes de compaprende_ejemplos y compaprende_quests
function normalizarEjemploDesdeBD(fila: any, idx = 0) {
  const base = fila && typeof fila.contenido === 'object' && fila.contenido !== null ? { ...fila.contenido, ...fila } : { ...fila };
  const c = fila && typeof fila.contenido === 'object' && fila.contenido !== null ? fila.contenido : {};

  const modoCodigo = (base.modoCodigo || c.modoCodigo || 'comparador') as 'comparador' | 'unico' | 'ninguno';
  const tipoPregunta = (base.tipoPregunta || c.tipoPregunta || 'simple') as 'simple' | 'compleja' | 'ninguna';
  const incluirBloques = base.incluirBloques !== undefined ? Boolean(base.incluirBloques) : c.incluirBloques !== undefined ? Boolean(c.incluirBloques) : true;
  const incluirCorrida = base.incluirCorrida !== undefined ? Boolean(base.incluirCorrida) : c.incluirCorrida !== undefined ? Boolean(c.incluirCorrida) : true;
  const puntos = Math.max(10, Number(base.puntos ?? c.puntos ?? 50) || 50);

  const opciones = Array.isArray(base.opcionesGuia) && base.opcionesGuia.length >= 2
    ? base.opcionesGuia
    : Array.isArray(c.opcionesGuia) && c.opcionesGuia.length >= 2
    ? c.opcionesGuia
    : [
        { id: 'a', texto: 'Aplicar la práctica recomendada de Flutter.', esCorrecta: true, retroalimentacion: 'Respuesta correcta.' },
        { id: 'b', texto: 'Omitir las validaciones del componente.', esCorrecta: false, retroalimentacion: 'Respuesta incorrecta.' }
      ];

  const criteriosRaw = base.criteriosCompleja ?? c.criteriosCompleja ?? [];
  const criteriosCompleja = Array.isArray(criteriosRaw)
    ? criteriosRaw.map((s: any) => String(s || '').trim()).filter(Boolean)
    : String(criteriosRaw || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  const bloques = Array.isArray(base.bloquesDesordenados) && base.bloquesDesordenados.length > 0
    ? base.bloquesDesordenados
    : Array.isArray(c.bloquesDesordenados) && c.bloquesDesordenados.length > 0
    ? c.bloquesDesordenados
    : [
        { id: 'b1', etiqueta: 'BLOQUE 1', fragmento: 'Definir la estructura principal del widget.' },
        { id: 'b2', etiqueta: 'BLOQUE 2', fragmento: 'Aplicar las propiedades y validaciones seguras.' },
        { id: 'b3', etiqueta: 'BLOQUE 3', fragmento: 'Retornar el componente optimizado en build().' }
      ];
  const orden = Array.isArray(base.ordenCorrecto) && base.ordenCorrecto.length > 0
    ? base.ordenCorrecto
    : Array.isArray(c.ordenCorrecto) && c.ordenCorrecto.length > 0
    ? c.ordenCorrecto
    : ['b1', 'b2', 'b3'];
  const corrida = Array.isArray(base.corridaEnFrio) && base.corridaEnFrio.length > 0
    ? base.corridaEnFrio
    : Array.isArray(c.corridaEnFrio) && c.corridaEnFrio.length > 0
    ? c.corridaEnFrio
    : [
        { paso: '1', entrada: 'Inicio', estado: 'Memoria lista', salida: 'Widget instanciado.' },
        { paso: '2', entrada: 'Validación', estado: 'Parámetros seguros', salida: 'Sin errores de estado.' },
        { paso: '3', entrada: 'Renderizado', estado: '60 FPS', salida: 'Vista mostrada correctamente.' }
      ];

  return {
    id: String(base.id || `ej-${idx + 1}`),
    orden: Number(base.orden ?? idx + 1),
    puntos,
    modoCodigo,
    tipoPregunta,
    incluirBloques,
    incluirCorrida,
    nivel: String(base.nivel || c.nivel || 'Básico'),
    tiempoEstimado: String(base.tiempoEstimado || c.tiempoEstimado || '15 min'),
    unidad: String(base.unidad || 'Flutter & Bases de Datos'),
    titulo: String(base.titulo || `Ejemplo práctico #${idx + 1}`),
    contexto: String(base.contexto || ''),
    codigoRiesgosoIA: String(base.codigoRiesgosoIA || c.codigoRiesgosoIA || ''),
    codigoEticoAuditado: String(base.codigoEticoAuditado || c.codigoEticoAuditado || ''),
    preguntaGuia: String(base.preguntaGuia || c.preguntaGuia || '¿Cuál es la solución correcta?'),
    opcionesGuia: opciones,
    preguntaCompleja: String(base.preguntaCompleja || c.preguntaCompleja || base.preguntaGuia || 'Desarrolla tu solución o explica técnicamente cómo resolver este caso:'),
    criteriosCompleja,
    solucionModeloCompleja: String(base.solucionModeloCompleja || c.solucionModeloCompleja || base.codigoEticoAuditado || ''),
    bloquesDesordenados: bloques,
    ordenCorrecto: orden,
    corridaEnFrio: corrida
  };
}

function normalizarQuestDesdeBD(fila: any, idx = 0) {
  const c = fila && typeof fila.contenido === 'object' && fila.contenido !== null ? fila.contenido : {};
  const opcionesRaw = Array.isArray(fila?.opciones) && fila.opciones.length >= 2
    ? fila.opciones
    : Array.isArray(c.opciones) && c.opciones.length >= 2
    ? c.opciones
    : [
        { id: 'a', texto: 'Opción A', correcta: true },
        { id: 'b', texto: 'Opción B', correcta: false },
        { id: 'c', texto: 'Opción C', correcta: false }
      ];
  const letras = ['a', 'b', 'c', 'd'];
  const opcionesLimpias = opcionesRaw.slice(0, 4).map((op: any, i: number) => ({
    id: letras[i] || String(op.id || i),
    texto: String(op.texto || `Opción ${i + 1}`),
    correcta: Boolean(op.correcta)
  }));
  if (!opcionesLimpias.some((o: any) => o.correcta) && opcionesLimpias[0]) {
    opcionesLimpias[0].correcta = true;
  }
  return {
    id: String(fila?.id || c.id || `quest-${idx + 1}`),
    orden: Number(fila?.orden ?? c.orden ?? idx + 1),
    nivel: String(fila?.nivel || c.nivel || 'Básico'),
    puntos: Number(fila?.puntos || c.puntos || 150),
    titulo: String(fila?.titulo || c.titulo || `Quest #${idx + 1}`),
    escenario: String(fila?.escenario || c.escenario || ''),
    codigoInspeccion: String(fila?.codigo_inspeccion || fila?.codigoInspeccion || c.codigoInspeccion || ''),
    pista: String(fila?.pista || c.pista || ''),
    pregunta: String(fila?.pregunta || c.pregunta || ''),
    opciones: opcionesLimpias,
    explicacion: String(fila?.explicacion || c.explicacion || 'Respuesta verificada por el docente.')
  };
}

// ============================================================================
// PANEL ADMINISTRADOR DE BASE DE DATOS (SOLO ROL 'admin', CON CIFRADO AUTOMÁTICO)
// ============================================================================
const TABLAS_ADMIN_BD = [
  {
    nombre: 'compaprende_usuarios',
    etiqueta: 'Usuarios, Roles y Cifrado',
    pk: 'id',
    pkAutogenerada: true,
    orden: 'id.asc',
    plantillaNueva: () => ({
      nombre: '',
      cedula: 'V-',
      correo: '',
      clave: '',
      rol: 'usuario',
      materia: 'Programación III (Flutter y BD Básica)',
      puntos: 0,
      racha_dias: 1,
      mejor_racha: 1,
      ultima_fecha_racha: obtenerFechaCaracasYYYYMMDD(0),
      aportes: '0 Quests + 0 Ejemplos',
      quests_resueltas: {},
      ejemplos_resueltos: {}
    })
  },
  {
    nombre: 'compaprende_quests',
    etiqueta: 'Quests del Docente',
    pk: 'id',
    pkAutogenerada: false,
    orden: 'orden.asc',
    plantillaNueva: () => ({
      id: `quest-doc-${Date.now()}`,
      orden: 1,
      nivel: 'Básico',
      titulo: '',
      escenario: '',
      codigo_inspeccion: '',
      pregunta: '',
      opciones: [
        { id: 'a', texto: 'Opción A', correcta: true },
        { id: 'b', texto: 'Opción B', correcta: false },
        { id: 'c', texto: 'Opción C', correcta: false }
      ],
      pista: '',
      explicacion: '',
      puntos: 150,
      contenido: {}
    })
  },
  {
    nombre: 'compaprende_ejemplos',
    etiqueta: 'Ejemplos del Docente',
    pk: 'id',
    pkAutogenerada: false,
    orden: 'orden.asc',
    plantillaNueva: () => ({
      id: `ej-doc-${Date.now()}`,
      orden: 1,
      unidad: 'Flutter Básico',
      nivel: 'Básico',
      puntos: 50,
      modo_codigo: 'comparador',
      tipo_pregunta: 'simple',
      titulo: '',
      contexto: '',
      contenido: {}
    })
  },
  {
    nombre: 'compaprende_avisos',
    etiqueta: 'Avisos de Inicio',
    pk: 'id',
    pkAutogenerada: true,
    orden: 'id.desc',
    plantillaNueva: () => ({
      titulo: '',
      contenido: '',
      importancia: 'informativo',
      autor_nombre: 'Docente',
      autor_correo: 'flavio@unimar.edu.ve',
      activo: true
    })
  },
  {
    nombre: 'compaprende_tematicas_foro',
    etiqueta: 'Temáticas del Foro',
    pk: 'id',
    pkAutogenerada: false,
    orden: 'orden.asc',
    plantillaNueva: () => ({
      id: `tematica_${Date.now()}`,
      numero: '05',
      titulo: '',
      descripcion: '',
      creado_por: 'Docente',
      orden: 5
    })
  },
  {
    nombre: 'compaprende_foro',
    etiqueta: 'Mensajes del Foro',
    pk: 'id',
    pkAutogenerada: false,
    orden: 'created_at.desc',
    plantillaNueva: () => ({
      id: `m-${Date.now()}`,
      tematica: 'estructura_prompts',
      autor: 'Administrador',
      autor_correo: 'admin@unimar.edu.ve',
      rol: 'Administrador Codethics',
      hora: 'Ahora',
      mensaje: '',
      codigo: '',
      nota_administrada: '',
      respuestas: []
    })
  }
];

function PanelAdminBaseDatos({
  tema,
  onSincronizarGlobal
}: {
  tema: any;
  onSincronizarGlobal: () => void;
}) {
  const [tablaSeleccionada, setTablaSeleccionada] = useState(TABLAS_ADMIN_BD[0]);
  const [filasBD, setFilasBD] = useState<any[]>([]);
  const [cargandoTabla, setCargandoTabla] = useState(false);
  const [busquedaAdmin, setBusquedaAdmin] = useState('');
  const [avisoAdmin, setAvisoAdmin] = useState({ tipo: '', texto: '' });
  const [modoEditor, setModoEditor] = useState<string | null>(null);
  const [borradorFila, setBorradorFila] = useState<any>({});
  const [textosJsonBorrador, setTextosJsonBorrador] = useState<Record<string, string>>({});
  const [pkOriginalEdicion, setPkOriginalEdicion] = useState<any>(null);
  const [idConfirmarBorrado, setIdConfirmarBorrado] = useState<any>(null);
  const [guardandoCambioBD, setGuardandoCambioBD] = useState(false);
  const [mostrarCedulasDescifradas, setMostrarCedulasDescifradas] = useState(false);
  const [requiere2FAPromocionAdmin, setRequiere2FAPromocionAdmin] = useState(false);
  const [codigo2FAPromocionAdmin, setCodigo2FAPromocionAdmin] = useState('');

  const cargarTablaActual = async (metaTabla = tablaSeleccionada) => {
    setCargandoTabla(true);
    try {
      const resp = await fetch(
        `${SUPABASE_REST_URL}/${metaTabla.nombre}?select=*&order=${metaTabla.orden}`,
        { method: 'GET', headers: obtenerHeadersSupabase() }
      );
      if (!resp.ok) throw new Error(await resp.text());
      const data = await resp.json();
      setFilasBD(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setAvisoAdmin({ tipo: 'error', texto: `Error al consultar ${metaTabla.nombre}: ${err.message}` });
    } finally {
      setCargandoTabla(false);
    }
  };

  useEffect(() => {
    setModoEditor(null);
    setIdConfirmarBorrado(null);
    setAvisoAdmin({ tipo: '', texto: '' });
    cargarTablaActual(tablaSeleccionada);
  }, [tablaSeleccionada]);

  const abrirEditorFila = (fila: any, modo = 'editar') => {
    const copia = { ...fila };
    if (tablaSeleccionada.nombre === 'compaprende_usuarios' && modo === 'editar' && copia.cedula) {
      copia.cedula = descifrarCedulaUsuario(copia.cedula);
    }
    const mapaJson: Record<string, string> = {};
    Object.keys(copia).forEach((col) => {
      if (copia[col] !== null && typeof copia[col] === 'object') {
        mapaJson[col] = JSON.stringify(copia[col], null, 2);
      }
    });
    setBorradorFila(copia);
    setTextosJsonBorrador(mapaJson);
    setPkOriginalEdicion(fila[tablaSeleccionada.pk]);
    setModoEditor(modo);
    setAvisoAdmin({ tipo: '', texto: '' });
  };

  const guardarRegistroAdminBD = async (e: React.FormEvent) => {
    e.preventDefault();
    setGuardandoCambioBD(true);
    setAvisoAdmin({ tipo: '', texto: '' });
    try {
      const payload = { ...borradorFila };
      for (const col of Object.keys(textosJsonBorrador)) {
        try {
          payload[col] = JSON.parse(textosJsonBorrador[col] || '{}');
        } catch {
          throw new Error(`El campo JSON "${col}" no tiene un formato JSON válido.`);
        }
      }
      delete payload.created_at;
      delete payload.actualizado_en;
      delete payload.ciclo_id;

      // Garantizar que contraseñas y cédulas se guarden siempre cifradas en la BD
      if (tablaSeleccionada.nombre === 'compaprende_usuarios') {
        const filaPrevia = filasBD.find((f) => String(f[tablaSeleccionada.pk]) === String(pkOriginalEdicion));
        const eraAdminAntes = modoEditor === 'editar' && String(filaPrevia?.rol || '').toLowerCase() === 'admin';
        const intentaAsignarAdmin = String(payload.rol || '').toLowerCase() === 'admin';

        if (intentaAsignarAdmin && !eraAdminAntes) {
          if (!requiere2FAPromocionAdmin) {
            const envio = await solicitarCodigo2FAAdmin();
            setRequiere2FAPromocionAdmin(true);
            setCodigo2FAPromocionAdmin('');
            setAvisoAdmin({
              tipo: 'ok',
              texto: `🛡️ Seguridad 2FA: ${envio.mensaje} Ingresa el código abajo para autorizar el rol de Administrador.`
            });
            setGuardandoCambioBD(false);
            return;
          }
          const verifPromocion = await verificarCodigoOEnlace2FAAdmin(codigo2FAPromocionAdmin);
          if (!verifPromocion.valido) {
            throw new Error(verifPromocion.errorMsg || 'Código 2FA incorrecto para asignar rol de Administrador.');
          }
        }

        if (payload.cedula) payload.cedula = cifrarCedulaUsuario(String(payload.cedula));
        if (payload.clave) payload.clave = cifrarClaveUsuario(String(payload.clave));
      }

      if (modoEditor === 'crear') {
        if (tablaSeleccionada.pkAutogenerada) delete payload[tablaSeleccionada.pk];
        const resp = await fetch(`${SUPABASE_REST_URL}/${tablaSeleccionada.nombre}`, {
          method: 'POST',
          headers: obtenerHeadersSupabase('return=representation'),
          body: JSON.stringify(payload)
        });
        if (!resp.ok) throw new Error(await resp.text());
        setAvisoAdmin({ tipo: 'ok', texto: `Registro creado y cifrado en ${tablaSeleccionada.nombre}.` });
      } else {
        const resp = await fetch(
          `${SUPABASE_REST_URL}/${tablaSeleccionada.nombre}?${tablaSeleccionada.pk}=eq.${encodeURIComponent(pkOriginalEdicion)}`,
          {
            method: 'PATCH',
            headers: obtenerHeadersSupabase('return=representation'),
            body: JSON.stringify(payload)
          }
        );
        if (!resp.ok) throw new Error(await resp.text());
        setAvisoAdmin({ tipo: 'ok', texto: `Registro actualizado en ${tablaSeleccionada.nombre}.` });
      }

      setModoEditor(null);
      setRequiere2FAPromocionAdmin(false);
      setCodigo2FAPromocionAdmin('');
      await cargarTablaActual(tablaSeleccionada);
      if (onSincronizarGlobal) onSincronizarGlobal();
    } catch (err: any) {
      setAvisoAdmin({ tipo: 'error', texto: `No se pudo guardar: ${err.message}` });
    } finally {
      setGuardandoCambioBD(false);
    }
  };

  const eliminarRegistroAdminBD = async (valorPk: any) => {
    setGuardandoCambioBD(true);
    try {
      const resp = await fetch(
        `${SUPABASE_REST_URL}/${tablaSeleccionada.nombre}?${tablaSeleccionada.pk}=eq.${encodeURIComponent(valorPk)}`,
        { method: 'DELETE', headers: obtenerHeadersSupabase('return=minimal') }
      );
      if (!resp.ok) throw new Error(await resp.text());
      setIdConfirmarBorrado(null);
      setAvisoAdmin({ tipo: 'ok', texto: `Registro eliminado de ${tablaSeleccionada.nombre}.` });
      await cargarTablaActual(tablaSeleccionada);
      if (onSincronizarGlobal) onSincronizarGlobal();
    } catch (err: any) {
      setAvisoAdmin({ tipo: 'error', texto: `Error al eliminar: ${err.message}` });
    } finally {
      setGuardandoCambioBD(false);
    }
  };

  const filasFiltradas = filasBD.filter((f) =>
    JSON.stringify(f).toLowerCase().includes(busquedaAdmin.toLowerCase())
  );
  const columnasVisibles = (
    filasBD.length > 0
      ? Object.keys(filasBD[0])
      : Object.keys(tablaSeleccionada.plantillaNueva())
  )
    .filter((c) => c !== 'ciclo_id')
    .slice(0, 7);

  return (
    <div>
      <div
        style={{
          backgroundColor: '#201b55',
          color: '#FFFFFF',
          borderRadius: '20px',
          padding: '1.4rem 1.6rem',
          marginBottom: '1.2rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem'
        }}
      >
        <div>
          <span
            style={{
              backgroundColor: '#38316e',
              color: '#d9d6ff',
              padding: '0.25rem 0.75rem',
              borderRadius: '999px',
              fontSize: '0.68rem',
              fontWeight: 600,
              letterSpacing: '0.4px'
            }}
          >
            ADMINISTRACIÓN DE BASE DE DATOS · CIFRADO SHA-256 ACTIVO
          </span>
          <h2 style={{ color: '#FFFFFF', fontSize: '1.35rem', fontWeight: 700, margin: '0.45rem 0 0.2rem 0' }}>
            Gestor Integral de Tablas PostgreSQL / Supabase
          </h2>
          <p style={{ color: '#cbc8e8', fontSize: '0.83rem', margin: 0 }}>
            Las contraseñas (`sha256$...`) y cédulas (`ced_enc_v1$...`) se almacenan cifradas automáticamente.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
          {tablaSeleccionada.nombre === 'compaprende_usuarios' && (
            <button
              type="button"
              onClick={() => setMostrarCedulasDescifradas(!mostrarCedulasDescifradas)}
              style={{
                padding: '0.55rem 0.9rem',
                backgroundColor: '#38316e',
                color: '#d9d6ff',
                border: '1px solid #4b4478',
                borderRadius: '9px',
                fontWeight: 600,
                fontSize: '0.76rem',
                cursor: 'pointer'
              }}
            >
              {mostrarCedulasDescifradas ? '🔒 Ver Cédulas Cifradas (BD)' : '🔓 Descifrar Cédulas en Vista'}
            </button>
          )}
          <button
            type="button"
            onClick={() => abrirEditorFila(tablaSeleccionada.plantillaNueva(), 'crear')}
            style={{
              padding: '0.55rem 1rem',
              backgroundColor: '#caef76',
              color: '#233511',
              border: 'none',
              borderRadius: '9px',
              fontWeight: 600,
              fontSize: '0.78rem',
              cursor: 'pointer'
            }}
          >
            + Nuevo registro
          </button>
          <button
            type="button"
            onClick={() => cargarTablaActual(tablaSeleccionada)}
            style={{
              padding: '0.55rem 0.95rem',
              backgroundColor: '#5146e5',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '9px',
              fontWeight: 600,
              fontSize: '0.78rem',
              cursor: 'pointer'
            }}
          >
            {cargandoTabla ? 'Recargando...' : 'Recargar'}
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        {TABLAS_ADMIN_BD.map((tb) => {
          const activa = tablaSeleccionada.nombre === tb.nombre;
          return (
            <button
              key={tb.nombre}
              type="button"
              onClick={() => setTablaSeleccionada(tb)}
              style={{
                padding: '0.5rem 0.9rem',
                borderRadius: '10px',
                border: activa ? '1.5px solid #5146e5' : `1px solid ${tema.borde}`,
                backgroundColor: activa ? '#f0eeff' : tema.tarjeta,
                color: activa ? '#5146e5' : tema.textoPrincipal,
                fontWeight: 600,
                fontSize: '0.77rem',
                cursor: 'pointer'
              }}
            >
              {tb.etiqueta}
            </button>
          );
        })}
      </div>

      {avisoAdmin.texto && (
        <div
          style={{
            backgroundColor: avisoAdmin.tipo === 'error' ? '#fef2f2' : '#f0eeff',
            color: avisoAdmin.tipo === 'error' ? '#991b1b' : '#201b55',
            border: `1px solid ${avisoAdmin.tipo === 'error' ? '#fecaca' : '#c6b9ff'}`,
            borderRadius: '10px',
            padding: '0.75rem 1rem',
            marginBottom: '1rem',
            fontSize: '0.82rem',
            fontWeight: 600
          }}
        >
          {avisoAdmin.texto}
        </div>
      )}

      {modoEditor && (
        <form
          onSubmit={guardarRegistroAdminBD}
          className="nexo-card"
          style={{ padding: '1.25rem', marginBottom: '1.2rem' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: tema.textoPrincipal }}>
              {modoEditor === 'crear'
                ? `Nuevo registro en ${tablaSeleccionada.nombre}`
                : `Editando [${tablaSeleccionada.pk} = ${pkOriginalEdicion}]`}
            </h3>
            <button
              type="button"
              onClick={() => setModoEditor(null)}
              style={{
                padding: '0.38rem 0.8rem',
                backgroundColor: tema.tarjetaSecundaria,
                color: tema.textoPrincipal,
                border: `1px solid ${tema.borde}`,
                borderRadius: '8px',
                fontWeight: 600,
                fontSize: '0.75rem',
                cursor: 'pointer'
              }}
            >
              Cancelar
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '0.8rem' }}>
            {Object.keys(borradorFila)
              .filter((col) => col !== 'created_at' && col !== 'actualizado_en' && col !== 'ciclo_id')
              .map((col) => {
                const esPkAuto = modoEditor === 'crear' && tablaSeleccionada.pkAutogenerada && col === tablaSeleccionada.pk;
                if (esPkAuto) return null;
                const esObjetoJson = Object.prototype.hasOwnProperty.call(textosJsonBorrador, col);
                const valActual = borradorFila[col];

                return (
                  <div
                    key={col}
                    style={{
                      gridColumn: esObjetoJson || String(valActual || '').length > 90 ? '1 / -1' : 'auto'
                    }}
                  >
                    <label
                      style={{
                        display: 'block',
                        fontSize: '0.74rem',
                        fontWeight: 600,
                        color: tema.textoSecundario,
                        marginBottom: '0.28rem'
                      }}
                    >
                      {col}
                      {tablaSeleccionada.nombre === 'compaprende_usuarios' && (col === 'clave' || col === 'cedula')
                        ? ' (Se guarda cifrada automáticamente)'
                        : ''}
                    </label>

                    {tablaSeleccionada.nombre === 'compaprende_usuarios' && col === 'rol' ? (
                      <select
                        value={valActual || 'usuario'}
                        onChange={(e) => setBorradorFila({ ...borradorFila, [col]: e.target.value })}
                        className="input"
                        style={{ height: '2.45rem', fontWeight: 600 }}
                      >
                        <option value="usuario">usuario (Estudiante)</option>
                        <option value="docente">docente (Profesor)</option>
                        <option value="admin">admin (Administrador Total)</option>
                      </select>
                    ) : typeof valActual === 'boolean' ? (
                      <select
                        value={valActual ? 'true' : 'false'}
                        onChange={(e) => setBorradorFila({ ...borradorFila, [col]: e.target.value === 'true' })}
                        className="input"
                        style={{ height: '2.45rem', fontWeight: 600 }}
                      >
                        <option value="true">true (Activo)</option>
                        <option value="false">false (Inactivo)</option>
                      </select>
                    ) : esObjetoJson ? (
                      <textarea
                        rows={5}
                        value={textosJsonBorrador[col] || ''}
                        onChange={(e) => setTextosJsonBorrador({ ...textosJsonBorrador, [col]: e.target.value })}
                        className="codethics-code-block"
                        style={{ width: '100%', fontSize: '0.76rem', padding: '0.6rem' }}
                      />
                    ) : typeof valActual === 'number' ? (
                      <input
                        type="number"
                        className="input"
                        value={valActual}
                        onChange={(e) => setBorradorFila({ ...borradorFila, [col]: Number(e.target.value) || 0 })}
                      />
                    ) : (
                      <input
                        type="text"
                        className="input"
                        value={valActual ?? ''}
                        readOnly={modoEditor === 'editar' && col === tablaSeleccionada.pk}
                        onChange={(e) => setBorradorFila({ ...borradorFila, [col]: e.target.value })}
                      />
                    )}
                  </div>
                );
              })}
          </div>

          {requiere2FAPromocionAdmin && (
            <div
              style={{
                marginTop: '0.9rem',
                padding: '0.85rem 1rem',
                backgroundColor: '#f0eeff',
                border: '1.5px solid #5146e5',
                borderRadius: '10px'
              }}
            >
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#201b55', marginBottom: '0.35rem' }}>
                🛡️ Ingresa el código de verificación enviado a {CORREO_VERIFICACION_ADMIN_2FA} para otorgar rol Admin:
              </label>
              <input
                type="text"
                className="input"
                value={codigo2FAPromocionAdmin}
                onChange={(e) => setCodigo2FAPromocionAdmin(e.target.value)}
                placeholder="Código de 6 dígitos o enlace de verificación recibido..."
                required
              />
            </div>
          )}

          <div style={{ marginTop: '1rem' }}>
            <button
              type="submit"
              disabled={guardandoCambioBD}
              style={{
                padding: '0.6rem 1.25rem',
                backgroundColor: '#5146e5',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '9px',
                fontWeight: 600,
                fontSize: '0.82rem',
                cursor: 'pointer'
              }}
            >
              {guardandoCambioBD ? 'Guardando...' : 'Guardar en base de datos'}
            </button>
          </div>
        </form>
      )}

      <div className="nexo-card" style={{ padding: '1.15rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.6rem',
            marginBottom: '0.9rem'
          }}
        >
          <input
            type="text"
            className="input"
            value={busquedaAdmin}
            onChange={(e) => setBusquedaAdmin(e.target.value)}
            placeholder={`Filtrar registros en ${tablaSeleccionada.nombre}...`}
            style={{ maxWidth: '420px', height: '2.4rem', fontSize: '0.82rem' }}
          />
          <span style={{ fontSize: '0.78rem', fontWeight: 600, color: tema.textoSecundario }}>
            {filasFiltradas.length} registro(s)
          </span>
        </div>

        <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          <table className="nexo-admin-table" style={{ width: '100%', minWidth: '580px', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
            <thead>
              <tr style={{ backgroundColor: '#201b55', color: '#FFFFFF' }}>
                {columnasVisibles.map((c) => (
                  <th key={c} style={{ padding: '0.6rem 0.7rem', textAlign: 'left', color: '#FFFFFF', fontWeight: 600 }}>
                    {c}
                  </th>
                ))}
                <th style={{ padding: '0.6rem 0.7rem', textAlign: 'right', color: '#FFFFFF', fontWeight: 600 }}>
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody>
              {filasFiltradas.map((fila, idx) => {
                const pkVal = fila[tablaSeleccionada.pk];
                return (
                  <tr
                    key={String(pkVal ?? idx)}
                    style={{
                      backgroundColor: idx % 2 === 0 ? tema.tarjetaSecundaria : tema.tarjeta,
                      color: tema.textoPrincipal,
                      borderBottom: `1px solid ${tema.borde}`
                    }}
                  >
                    {columnasVisibles.map((c) => {
                      let v = fila[c];
                      if (
                        tablaSeleccionada.nombre === 'compaprende_usuarios' &&
                        c === 'cedula' &&
                        mostrarCedulasDescifradas
                      ) {
                        v = `${descifrarCedulaUsuario(v)} (🔓)`;
                      }
                      const textoCelda =
                        v === null || v === undefined
                          ? '—'
                          : typeof v === 'object'
                          ? JSON.stringify(v).slice(0, 48) + (JSON.stringify(v).length > 48 ? '…' : '')
                          : String(v).slice(0, 46) + (String(v).length > 46 ? '…' : '');
                      return (
                        <td key={c} style={{ padding: '0.58rem 0.7rem', fontWeight: c === 'rol' ? 700 : 500 }}>
                          {textoCelda}
                        </td>
                      );
                    })}
                    <td style={{ padding: '0.58rem 0.7rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        onClick={() => abrirEditorFila(fila, 'editar')}
                        style={{
                          padding: '0.32rem 0.65rem',
                          backgroundColor: '#f0eeff',
                          color: '#5146e5',
                          border: 'none',
                          borderRadius: '6px',
                          fontWeight: 600,
                          fontSize: '0.73rem',
                          cursor: 'pointer',
                          marginRight: '0.35rem'
                        }}
                      >
                        Editar
                      </button>
                      {idConfirmarBorrado === pkVal ? (
                        <>
                          <button
                            type="button"
                            onClick={() => eliminarRegistroAdminBD(pkVal)}
                            style={{
                              padding: '0.32rem 0.65rem',
                              backgroundColor: '#dc2626',
                              color: '#FFFFFF',
                              border: 'none',
                              borderRadius: '6px',
                              fontWeight: 600,
                              fontSize: '0.73rem',
                              cursor: 'pointer',
                              marginRight: '0.25rem'
                            }}
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => setIdConfirmarBorrado(null)}
                            style={{
                              padding: '0.32rem 0.55rem',
                              backgroundColor: tema.tarjetaSecundaria,
                              color: tema.textoPrincipal,
                              border: `1px solid ${tema.borde}`,
                              borderRadius: '6px',
                              fontWeight: 600,
                              fontSize: '0.73rem',
                              cursor: 'pointer'
                            }}
                          >
                            No
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setIdConfirmarBorrado(pkVal)}
                          style={{
                            padding: '0.32rem 0.65rem',
                            backgroundColor: '#fee2e2',
                            color: '#991b1b',
                            border: 'none',
                            borderRadius: '6px',
                            fontWeight: 600,
                            fontSize: '0.73rem',
                            cursor: 'pointer'
                          }}
                        >
                          Eliminar
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// COMPONENTE PRINCIPAL DEL PORTAL CODETHICS (DISEÑO FIGMA · SIN NOTICIAS NI IA)
// ============================================================================
export default function App() {
  const [usuarios, setUsuarios] = useState<any[]>([]);
  const [usuarioActivo, setUsuarioActivo] = useState<any>(() => {
    try {
      const sesion = localStorage.getItem('sesion_compaprende_p3');
      if (!sesion) return null;
      const parsed = JSON.parse(sesion);
      if (!tieneSesionAdmin2FAVigente(parsed)) {
        localStorage.removeItem('sesion_compaprende_p3');
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  });
  const usuarioActivoRef = useRef(usuarioActivo);
  useEffect(() => {
    usuarioActivoRef.current = usuarioActivo;
  }, [usuarioActivo]);

  const [cargandoAuth, setCargandoAuth] = useState(false);

  // Estado de Acceso (Login / Registro + CAPTCHA Anti-Bots + Verificación 2FA de Admin)
  const [vistaAcceso, setVistaAcceso] = useState<'login' | 'registro'>('login');
  const [rolRegistroSeleccionado, setRolRegistroSeleccionado] = useState<'usuario' | 'admin'>('usuario');
  const [nombre, setNombre] = useState('');
  const [cedula, setCedula] = useState('');
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [confirmarClave, setConfirmarClave] = useState('');
  const [captchaValido, setCaptchaValido] = useState(false);
  const [semillaCaptcha, setSemillaCaptcha] = useState(1);
  const tiempoAperturaRegistroRef = useRef<number>(Date.now());
  const [alertaAcceso, setAlertaAcceso] = useState({ tipo: '', texto: '' });

  // Estado del Desafío de Validación en 2 Pasos (2FA) exclusivo para cuentas Admin
  const [desafioAdmin2FA, setDesafioAdmin2FA] = useState<any>(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_DESAFIO_ADMIN_2FA);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || Date.now() - Number(parsed.creadoEn || 0) > 15 * 60 * 1000) {
        sessionStorage.removeItem(STORAGE_DESAFIO_ADMIN_2FA);
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  });
  const [codigoEntrada2FA, setCodigoEntrada2FA] = useState('');
  const [verificando2FA, setVerificando2FA] = useState(false);
  const [reenviando2FA, setReenviando2FA] = useState(false);
  const [segundosCooldown2FA, setSegundosCooldown2FA] = useState(0);

  // Navegación lateral, búsqueda global (⌘K), ajustes y tour
  const [seccionActiva, setSeccionActiva] = useState('principal');
  const [modoNoche, setModoNoche] = useState(false);
  const [menuEngranajeAbierto, setMenuEngranajeAbierto] = useState(false);
  const [menuLateralMovilAbierto, setMenuLateralMovilAbierto] = useState(false);
  const [busquedaGlobalTop, setBusquedaGlobalTop] = useState('');
  const [focoBusquedaGlobal, setFocoBusquedaGlobal] = useState(false);
  const inputBusquedaGlobalRef = useRef<HTMLInputElement | null>(null);
  const contBusquedaGlobalRef = useRef<HTMLDivElement | null>(null);
  const driverTourRef = useRef<any>(null);

  // Transiciones coreografiadas por JSON
  const [claveAnimacionSeccion, setClaveAnimacionSeccion] = useState(0);
  const [direccionAnimacionJSON, setDireccionAnimacionJSON] = useState<'derecha' | 'izquierda'>('derecha');
  const [infoTransicionActiva, setInfoTransicionActiva] = useState<any>(null);
  const timerTransicionRef = useRef<any>(null);

  // Ejemplos gestionados por el Docente (sincronizados con compaprende_ejemplos)
  const [ejemplosActivos, setEjemplosActivos] = useState<any[]>(EJEMPLOS_BASE_DOCENTE);
  const [indiceEjemplo, setIndiceEjemplo] = useState(0);
  const [ejemplosResueltosIds, setEjemplosResueltosIds] = useState<Record<string, any>>(() => {
    try {
      const sesion = localStorage.getItem('sesion_compaprende_p3');
      const u = sesion ? JSON.parse(sesion) : null;
      return u?.ejemplos_resueltos && typeof u.ejemplos_resueltos === 'object' ? u.ejemplos_resueltos : {};
    } catch {
      return {};
    }
  });
  const [seleccionBorradorGuia, setSeleccionBorradorGuia] = useState<string | null>(null);
  const [guiasConfirmadasPorEjemplo, setGuiasConfirmadasPorEjemplo] = useState<Record<string, any>>({});
  const [textosRespuestaCompleja, setTextosRespuestaCompleja] = useState<Record<string, string>>({});
  const [evaluacionesComplejasPorEjemplo, setEvaluacionesComplejasPorEjemplo] = useState<Record<string, any>>({});
  const [bloquesAprobadosPorEjemplo, setBloquesAprobadosPorEjemplo] = useState<Record<string, boolean>>({});
  const [bloquesSeleccionados, setBloquesSeleccionados] = useState<any[]>([]);
  const [mensajeValidacionBloques, setMensajeValidacionBloques] = useState<string | null>(null);
  const [pasoCorridaActual, setPasoCorridaActual] = useState(0);

  // Editor Docente Modular de Ejemplos (el profesor decide la estructura exacta)
  const [mostrarFormEjemploDocente, setMostrarFormEjemploDocente] = useState(false);
  const [idEjemploEditando, setIdEjemploEditando] = useState<string | null>(null);
  const [idEjemploConfirmarEliminar, setIdEjemploConfirmarEliminar] = useState<string | null>(null);
  const [guardandoEjemploDocente, setGuardandoEjemploDocente] = useState(false);
  const [avisoErrorFormEjemplo, setAvisoErrorFormEjemplo] = useState('');
  const [formEjemplo, setFormEjemplo] = useState({
    unidad: 'Flutter Básico · Layouts',
    nivel: 'Básico',
    tiempoEstimado: '15 min',
    puntos: 50,
    titulo: '',
    contexto: '',
    modoCodigo: 'comparador' as 'comparador' | 'unico' | 'ninguno',
    codigoIncorrecto: '',
    codigoCorrecto: '',
    tipoPregunta: 'simple' as 'simple' | 'compleja' | 'ninguna',
    preguntaGuia: '',
    opcionesSimples: [
      { id: 'a', texto: '' },
      { id: 'b', texto: '' },
      { id: 'c', texto: '' }
    ],
    idOpcionSimpleCorrecta: 'a',
    retroSimpleCorrecta: '¡Correcto! Aplicaste el criterio adecuado.',
    retroSimpleIncorrecta: 'Incorrecto. Revisa nuevamente la explicación y la estructura del código.',
    preguntaCompleja: '',
    criteriosComplejaTexto: '',
    solucionModeloCompleja: '',
    incluirBloques: true,
    bloquesOrdenados: ['', '', ''],
    bloquesDistractores: [''],
    incluirCorrida: false,
    pasosCorrida: [
      { entrada: 'Inicio de vista', estado: 'Variables inicializadas', salida: 'Árbol de widgets preparado' },
      { entrada: 'Validación lógica', estado: 'Restricciones aplicadas', salida: 'Estado seguro en memoria' },
      { entrada: 'Renderizado final', estado: '60 FPS estables', salida: 'Componente mostrado sin errores' }
    ]
  });

  // Quests gestionadas por el Docente (sincronizadas con compaprende_quests)
  const [questsActivas, setQuestsActivas] = useState<any[]>(QUESTS_BASE_DOCENTE);
  const [respuestasQuests, setRespuestasQuests] = useState<Record<string, string>>(() => {
    try {
      const sesion = localStorage.getItem('sesion_compaprende_p3');
      const u = sesion ? JSON.parse(sesion) : null;
      return u?.quests_resueltas && typeof u.quests_resueltas === 'object' ? u.quests_resueltas : {};
    } catch {
      return {};
    }
  });
  const [seleccionBorradorQuests, setSeleccionBorradorQuests] = useState<Record<string, string>>({});
  const [pistasAbiertas, setPistasAbiertas] = useState<Record<string, boolean>>({});
  const [puntosHistoricosQuests, setPuntosHistoricosQuests] = useState<number>(() => {
    try {
      const sesion = localStorage.getItem('sesion_compaprende_p3');
      const u = sesion ? JSON.parse(sesion) : null;
      if (!u) return 0;
      const ejObj = u.ejemplos_resueltos && typeof u.ejemplos_resueltos === 'object' ? u.ejemplos_resueltos : {};
      const ptsEj = calcularPuntosEjemplosMap(ejObj);
      return Math.max(0, (Number(u.puntos) || 0) - ptsEj);
    } catch {
      return 0;
    }
  });

  // Editor Docente de Quests
  const [mostrarFormQuestDocente, setMostrarFormQuestDocente] = useState(false);
  const [idQuestEditando, setIdQuestEditando] = useState<string | null>(null);
  const [idQuestConfirmarEliminar, setIdQuestConfirmarEliminar] = useState<string | null>(null);
  const [guardandoQuestDocente, setGuardandoQuestDocente] = useState(false);
  const [avisoEstadoQuestBD, setAvisoEstadoQuestBD] = useState<{ tipo: 'ok' | 'error' | ''; texto: string }>({ tipo: '', texto: '' });
  const [formQuest, setFormQuest] = useState({
    nivel: 'Básico · Flutter',
    puntos: 150,
    titulo: '',
    escenario: '',
    codigoInspeccion: '',
    pista: '',
    pregunta: '',
    opcionA: '',
    opcionB: '',
    opcionC: '',
    opcionD: '',
    idCorrecta: 'a',
    explicacion: ''
  });

  // Foro Estudiantil y Temáticas del Docente
  const [tematicasForo, setTematicasForo] = useState<any[]>(TEMATICAS_FORO);
  const [sidebarForoAbierta, setSidebarForoAbierta] = useState(true);
  const [tematicaForoActiva, setTematicaForoActiva] = useState('estructura_prompts');
  const [mensajesForo, setMensajesForo] = useState<Record<string, any[]>>(MENSAJES_INICIALES_FORO);
  const [mostrarFormTematica, setMostrarFormTematica] = useState(false);
  const [idTematicaEditando, setIdTematicaEditando] = useState<string | null>(null);
  const [tituloNuevaTematica, setTituloNuevaTematica] = useState('');
  const [descNuevaTematica, setDescNuevaTematica] = useState('');
  const [guardandoTematica, setGuardandoTematica] = useState(false);
  const [idTematicaConfirmarQuitar, setIdTematicaConfirmarQuitar] = useState<string | null>(null);
  const [textoChatInferior, setTextoChatInferior] = useState('');
  const [mostrarCodigoInferior, setMostrarCodigoInferior] = useState(false);
  const [codigoChatInferior, setCodigoChatInferior] = useState('');
  const [idComentarioRespondiendo, setIdComentarioRespondiendo] = useState<string | null>(null);
  const [textoRespuesta, setTextoRespuesta] = useState('');
  const [mostrarCodigoRespuesta, setMostrarCodigoRespuesta] = useState(false);
  const [codigoRespuesta, setCodigoRespuesta] = useState('');
  const [idComentarioAdministrando, setIdComentarioAdministrando] = useState<string | null>(null);
  const [textoAdministrarNota, setTextoAdministrarNota] = useState('');

  // Avisos del Docente en Página de Inicio
  const [avisosInicio, setAvisosInicio] = useState<any[]>([]);
  const [mostrarFormAviso, setMostrarFormAviso] = useState(false);
  const [idAvisoEditando, setIdAvisoEditando] = useState<any>(null);
  const [idAvisoConfirmarQuitar, setIdAvisoConfirmarQuitar] = useState<any>(null);
  const [tituloNuevoAviso, setTituloNuevoAviso] = useState('');
  const [contenidoNuevoAviso, setContenidoNuevoAviso] = useState('');
  const [importanciaNuevoAviso, setImportanciaNuevoAviso] = useState('informativo');
  const [guardandoAviso, setGuardandoAviso] = useState(false);

  // Easter Egg en 2026 (18 clics seguidos)
  const [clics2026, setClics2026] = useState(0);
  const timerEasterEggRef = useRef<any>(null);

  const rolUsuarioActual = String(usuarioActivo?.rol || 'usuario').toLowerCase();
  const sesionAdminVerificada2FA = tieneSesionAdmin2FAVigente(usuarioActivo);
  const esAdmin = rolUsuarioActual === 'admin' && sesionAdminVerificada2FA;
  const esDocenteOAdmin = rolUsuarioActual === 'docente' || esAdmin;

  useEffect(() => {
    if (segundosCooldown2FA <= 0) return undefined;
    const t = setTimeout(() => setSegundosCooldown2FA((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(t);
  }, [segundosCooldown2FA]);

  useEffect(() => {
    try {
      if (desafioAdmin2FA) {
        sessionStorage.setItem(STORAGE_DESAFIO_ADMIN_2FA, JSON.stringify(desafioAdmin2FA));
      } else {
        sessionStorage.removeItem(STORAGE_DESAFIO_ADMIN_2FA);
      }
    } catch {}
  }, [desafioAdmin2FA]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', modoNoche ? 'dark' : 'light');
    }
  }, [modoNoche]);

  useEffect(() => {
    const manejarAtajoCmdK = (ev: KeyboardEvent) => {
      if ((ev.metaKey || ev.ctrlKey) && String(ev.key || '').toLowerCase() === 'k') {
        ev.preventDefault();
        if (inputBusquedaGlobalRef.current) {
          inputBusquedaGlobalRef.current.focus();
          setFocoBusquedaGlobal(true);
        }
      } else if (ev.key === 'Escape') {
        setFocoBusquedaGlobal(false);
        setMenuLateralMovilAbierto(false);
        setMenuEngranajeAbierto(false);
      }
    };
    const cerrarClickAfuera = (ev: MouseEvent) => {
      if (contBusquedaGlobalRef.current && !contBusquedaGlobalRef.current.contains(ev.target as Node)) {
        setFocoBusquedaGlobal(false);
      }
    };
    window.addEventListener('keydown', manejarAtajoCmdK);
    document.addEventListener('mousedown', cerrarClickAfuera);
    return () => {
      window.removeEventListener('keydown', manejarAtajoCmdK);
      document.removeEventListener('mousedown', cerrarClickAfuera);
    };
  }, []);

  const cambiarSeccionConTransicion = (nuevaSeccion: string) => {
    setMenuLateralMovilAbierto(false);
    setFocoBusquedaGlobal(false);
    if (nuevaSeccion === seccionActiva) return;
    const cfgOrigen = TRANSICIONES_APARTADOS_JSON[seccionActiva] || TRANSICIONES_APARTADOS_JSON.principal;
    const cfgDestino = TRANSICIONES_APARTADOS_JSON[nuevaSeccion] || TRANSICIONES_APARTADOS_JSON.principal;
    setDireccionAnimacionJSON(cfgDestino.orden >= cfgOrigen.orden ? 'derecha' : 'izquierda');
    setSeccionActiva(nuevaSeccion);
    setClaveAnimacionSeccion((prev) => prev + 1);
    setInfoTransicionActiva(cfgDestino);
    if (timerTransicionRef.current) clearTimeout(timerTransicionRef.current);
    timerTransicionRef.current = setTimeout(() => setInfoTransicionActiva(null), 520);
  };

  // ==========================================================================
  // SINCRONIZACIÓN DE RACHAS, USUARIOS, QUESTS, EJEMPLOS, AVISOS Y FORO EN BD
  // ==========================================================================
  const sincronizarRachaUsuarioEnBD = async (usuarioDB: any) => {
    if (!usuarioDB || !usuarioDB.correo) return usuarioDB;
    const hoy = obtenerFechaCaracasYYYYMMDD(0);
    const ayer = obtenerFechaCaracasYYYYMMDD(-1);
    const ultimaFecha = String(usuarioDB.ultima_fecha_racha || '').trim();
    const rachaPrevia = Math.max(1, Number(usuarioDB.racha_dias) || 1);
    const mejorPrevio = Math.max(rachaPrevia, Number(usuarioDB.mejor_racha) || 1);

    let nuevaRacha = rachaPrevia;
    let nuevoMejor = mejorPrevio;
    let requiereGuardar = false;

    if (ultimaFecha === hoy) {
      if (!usuarioDB.racha_dias || Number(usuarioDB.racha_dias) < 1) {
        nuevaRacha = 1;
        requiereGuardar = true;
      }
    } else if (ultimaFecha === ayer) {
      nuevaRacha = rachaPrevia + 1;
      nuevoMejor = Math.max(mejorPrevio, nuevaRacha);
      requiereGuardar = true;
    } else {
      nuevaRacha = 1;
      nuevoMejor = Math.max(Number(usuarioDB.mejor_racha) || 1, 1);
      requiereGuardar = true;
    }

    const usuarioConRacha = {
      ...usuarioDB,
      rol: usuarioDB.rol || 'usuario',
      racha_dias: nuevaRacha,
      mejor_racha: nuevoMejor,
      ultima_fecha_racha: hoy
    };

    if (requiereGuardar) {
      try {
        const filtro = usuarioDB.id
          ? `id=eq.${encodeURIComponent(usuarioDB.id)}`
          : `correo=ilike.${encodeURIComponent(usuarioDB.correo.trim())}`;
        await fetch(`${SUPABASE_REST_URL}/compaprende_usuarios?${filtro}`, {
          method: 'PATCH',
          headers: obtenerHeadersSupabase('return=minimal'),
          body: JSON.stringify({
            racha_dias: nuevaRacha,
            mejor_racha: nuevoMejor,
            ultima_fecha_racha: hoy
          })
        });
      } catch (err) {
        console.error('Error sincronizando racha:', err);
      }
    }
    return usuarioConRacha;
  };

  const cargarUsuariosDesdeSupabase = async () => {
    try {
      const resp = await fetch(`${SUPABASE_REST_URL}/compaprende_usuarios?select=*&order=puntos.desc`, {
        method: 'GET',
        headers: obtenerHeadersSupabase()
      });
      if (!resp.ok) return null;
      const data = await resp.json();
      if (Array.isArray(data)) setUsuarios(data);
      return data;
    } catch {
      return null;
    }
  };

  const cargarQuestsDesdeSupabase = async () => {
    try {
      const resp = await fetch(`${SUPABASE_REST_URL}/compaprende_quests?select=*&order=orden.asc`, {
        method: 'GET',
        headers: obtenerHeadersSupabase()
      });
      if (resp.ok) {
        const data = await resp.json();
        if (Array.isArray(data)) {
          const limpias = data.filter(
            (q) =>
              q &&
              !String(q.id || '').startsWith('q-8am-') &&
              !String(q.id || '').startsWith('q-verif-') &&
              !String(q.id || '').startsWith('q-ia-')
          );
          if (limpias.length > 0) {
            setQuestsActivas(limpias.map((q, idx) => normalizarQuestDesdeBD(q, idx)));
          }
        }
      }
    } catch (err) {
      console.error('Error cargando quests:', err);
    }
  };

  const cargarEjemplosDesdeSupabase = async () => {
    try {
      const resp = await fetch(`${SUPABASE_REST_URL}/compaprende_ejemplos?select=*&order=orden.asc`, {
        method: 'GET',
        headers: obtenerHeadersSupabase()
      });
      if (resp.ok) {
        const data = await resp.json();
        if (Array.isArray(data)) {
          const limpios = data.filter(
            (ej) =>
              ej &&
              !String(ej.id || '').startsWith('ej-8am-') &&
              !String(ej.id || '').startsWith('ej-verif-') &&
              !String(ej.id || '').startsWith('ej-ia-')
          );
          if (limpios.length > 0) {
            setEjemplosActivos(limpios.map((ej, idx) => normalizarEjemploDesdeBD(ej, idx)));
          }
        }
      }
    } catch (err) {
      console.error('Error cargando ejemplos:', err);
    }
  };

  const cargarAvisosDesdeSupabase = async () => {
    try {
      const resp = await fetch(`${SUPABASE_REST_URL}/compaprende_avisos?activo=eq.true&select=*&order=created_at.desc`, {
        method: 'GET',
        headers: obtenerHeadersSupabase()
      });
      if (resp.ok) {
        const data = await resp.json();
        if (Array.isArray(data)) setAvisosInicio(data);
      }
    } catch (err) {
      console.error('Error cargando avisos:', err);
    }
  };

  const cargarTematicasDesdeSupabase = async () => {
    try {
      const resp = await fetch(`${SUPABASE_REST_URL}/compaprende_tematicas_foro?select=*&order=orden.asc`, {
        method: 'GET',
        headers: obtenerHeadersSupabase()
      });
      if (resp.ok) {
        const data = await resp.json();
        if (Array.isArray(data) && data.length > 0) setTematicasForo(data);
      }
    } catch (err) {
      console.error('Error cargando temáticas:', err);
    }
  };

  const cargarForoDesdeSupabase = async (correoActual = '') => {
    try {
      const resp = await fetch(`${SUPABASE_REST_URL}/compaprende_foro?select=*&order=created_at.asc`, {
        method: 'GET',
        headers: obtenerHeadersSupabase()
      });
      if (!resp.ok) return;
      const filas = await resp.json();
      if (Array.isArray(filas)) {
        const agrupado: Record<string, any[]> = {
          estructura_prompts: [],
          ia_tareas_especificas: [],
          errores_ia: [],
          forma_usarlas: []
        };
        filas.forEach((f) => {
          if (!f || f.id === 'sistema_ciclo_diario_8am' || f.tematica === '__sistema_ciclo_8am__' || f.tematica === 'noticias_24h') {
            return;
          }
          const claveT = f.tematica || 'estructura_prompts';
          if (!agrupado[claveT]) agrupado[claveT] = [];
          agrupado[claveT].push({
            id: f.id,
            autor: f.autor,
            autorCorreo: f.autor_correo || '',
            rol: f.rol || 'Estudiante de Programación III',
            hora: f.hora || 'Ahora',
            esPropio: Boolean(correoActual && f.autor_correo && f.autor_correo.toLowerCase() === correoActual.toLowerCase()),
            mensaje: f.mensaje,
            codigo: f.codigo || '',
            notaAdministrada: f.nota_administrada || '',
            respuestas: Array.isArray(f.respuestas) ? f.respuestas : []
          });
        });
        setMensajesForo(agrupado);
      }
    } catch (err) {
      console.error('Error cargando foro:', err);
    }
  };

  useEffect(() => {
    const inicializarPortal = async () => {
      const [listaUsuariosDB] = await Promise.all([
        cargarUsuariosDesdeSupabase(),
        cargarQuestsDesdeSupabase(),
        cargarEjemplosDesdeSupabase(),
        cargarAvisosDesdeSupabase(),
        cargarTematicasDesdeSupabase()
      ]);
      const correoSesion = usuarioActivo?.correo?.trim()?.toLowerCase() || '';
      await cargarForoDesdeSupabase(correoSesion);

      if (usuarioActivo && Array.isArray(listaUsuariosDB)) {
        const usuarioVerificado = listaUsuariosDB.find((u) => u.correo?.toLowerCase() === correoSesion);
        if (!usuarioVerificado) {
          localStorage.removeItem('sesion_compaprende_p3');
          setUsuarioActivo(null);
        } else if (String(usuarioVerificado.rol || '').toLowerCase() === 'admin' && !tieneSesionAdmin2FAVigente(usuarioActivo)) {
          // Si la cuenta es Admin pero no posee sello 2FA vigente, revocar acceso inmediato hasta validar en 2 pasos
          localStorage.removeItem('sesion_compaprende_p3');
          setUsuarioActivo(null);
        } else {
          const conRacha = await sincronizarRachaUsuarioEnBD(usuarioVerificado);
          const usuarioHidratado =
            String(conRacha.rol || '').toLowerCase() === 'admin'
              ? {
                  ...conRacha,
                  verificado_2fa_ts: usuarioActivo.verificado_2fa_ts,
                  verificado_2fa_uid: usuarioActivo.verificado_2fa_uid,
                  sello_2fa: usuarioActivo.sello_2fa
                }
              : conRacha;
          const qGuardadas = usuarioHidratado.quests_resueltas && typeof usuarioHidratado.quests_resueltas === 'object' ? usuarioHidratado.quests_resueltas : {};
          const ejGuardados = usuarioHidratado.ejemplos_resueltos && typeof usuarioHidratado.ejemplos_resueltos === 'object' ? usuarioHidratado.ejemplos_resueltos : {};
          const ptsEj = calcularPuntosEjemplosMap(ejGuardados);
          const ptsQ = Math.max(0, (Number(usuarioHidratado.puntos) || 0) - ptsEj);
          setRespuestasQuests(qGuardadas);
          setEjemplosResueltosIds(ejGuardados);
          setPuntosHistoricosQuests(ptsQ);
          setUsuarioActivo(usuarioHidratado);
        }
      }
    };
    inicializarPortal();

    const intervaloSync = setInterval(() => {
      const actual = usuarioActivoRef.current;
      const correoActual = actual?.correo?.trim()?.toLowerCase() || '';
      cargarUsuariosDesdeSupabase();
      cargarQuestsDesdeSupabase();
      cargarEjemplosDesdeSupabase();
      cargarAvisosDesdeSupabase();
      cargarTematicasDesdeSupabase();
      cargarForoDesdeSupabase(correoActual);
    }, 12000);
    return () => clearInterval(intervaloSync);
  }, []);

  useEffect(() => {
    try {
      if (usuarioActivo) {
        localStorage.setItem('sesion_compaprende_p3', JSON.stringify(usuarioActivo));
      } else {
        localStorage.removeItem('sesion_compaprende_p3');
      }
    } catch {}
  }, [usuarioActivo]);

  const guardarProgresoUsuarioEnSupabase = async (
    nuevosPuntosTotales: number,
    nuevosAportesTexto: string,
    nuevasQuestsMap: Record<string, string>,
    nuevosEjemplosMap: Record<string, boolean>
  ) => {
    const usuarioTarget = usuarioActivoRef.current || usuarioActivo;
    if (!usuarioTarget || !usuarioTarget.correo) return;
    try {
      const filtro = usuarioTarget.id
        ? `id=eq.${encodeURIComponent(usuarioTarget.id)}`
        : `correo=ilike.${encodeURIComponent(usuarioTarget.correo.trim())}`;
      const payloadProgreso = {
        puntos: nuevosPuntosTotales,
        aportes: nuevosAportesTexto,
        quests_resueltas: nuevasQuestsMap,
        ejemplos_resueltos: nuevosEjemplosMap
      };
      const resp = await fetch(`${SUPABASE_REST_URL}/compaprende_usuarios?${filtro}`, {
        method: 'PATCH',
        headers: obtenerHeadersSupabase('return=representation'),
        body: JSON.stringify(payloadProgreso)
      });
      if (!resp.ok) return;
      const actualizado = await resp.json();
      const filaActualizada = Array.isArray(actualizado) ? actualizado[0] : null;
      setUsuarioActivo((prev: any) => (prev ? { ...prev, ...(filaActualizada || {}), ...payloadProgreso } : prev));
      cargarUsuariosDesdeSupabase();
    } catch (err) {
      console.error('Error guardando progreso:', err);
    }
  };

  // ==========================================================================
  // GESTIÓN DOCENTE DE QUESTS (CREAR, EDITAR Y ELIMINAR PARA TODOS LOS ESTUDIANTES)
  // ==========================================================================
  const abrirNuevoFormularioQuestDocente = () => {
    setIdQuestEditando(null);
    setAvisoEstadoQuestBD({ tipo: '', texto: '' });
    setFormQuest({
      nivel: 'Básico · Flutter',
      puntos: 150,
      titulo: '',
      escenario: '',
      codigoInspeccion: '',
      pista: '',
      pregunta: '',
      opcionA: '',
      opcionB: '',
      opcionC: '',
      opcionD: '',
      idCorrecta: 'a',
      explicacion: ''
    });
    setMostrarFormQuestDocente(true);
  };

  const iniciarEdicionQuestDocente = (q: any) => {
    if (!esDocenteOAdmin) return;
    setAvisoEstadoQuestBD({ tipo: '', texto: '' });
    const opA = q.opciones?.[0]?.texto || '';
    const opB = q.opciones?.[1]?.texto || '';
    const opC = q.opciones?.[2]?.texto || '';
    const opD = q.opciones?.[3]?.texto || '';
    const correctaId = q.opciones?.find((o: any) => o.correcta)?.id || 'a';
    setIdQuestEditando(q.id);
    setFormQuest({
      nivel: q.nivel || 'Básico · Flutter',
      puntos: Number(q.puntos) || 150,
      titulo: q.titulo || '',
      escenario: q.escenario || '',
      codigoInspeccion: q.codigoInspeccion || '',
      pista: q.pista || '',
      pregunta: q.pregunta || '',
      opcionA: opA,
      opcionB: opB,
      opcionC: opC,
      opcionD: opD,
      idCorrecta: correctaId,
      explicacion: q.explicacion || ''
    });
    setMostrarFormQuestDocente(true);
  };

  const construirFilaQuestParaBD = (qObj: any, idxFallback = 1) => {
    const puntosNum = Math.max(10, Number(qObj.puntos) || 150);
    const ordenNum = Number(qObj.orden) || idxFallback;
    const codigoStr = String(qObj.codigoInspeccion || qObj.codigo_inspeccion || '').trim();
    const opcionesArr = Array.isArray(qObj.opciones) ? qObj.opciones : [];
    const contenidoCompleto = {
      id: qObj.id,
      orden: ordenNum,
      nivel: String(qObj.nivel || 'Básico').trim(),
      puntos: puntosNum,
      titulo: String(qObj.titulo || '').trim(),
      escenario: String(qObj.escenario || '').trim(),
      codigoInspeccion: codigoStr,
      pista: String(qObj.pista || '').trim(),
      pregunta: String(qObj.pregunta || '').trim(),
      opciones: opcionesArr,
      explicacion: String(qObj.explicacion || '').trim()
    };
    return {
      id: qObj.id,
      orden: ordenNum,
      nivel: contenidoCompleto.nivel,
      titulo: contenidoCompleto.titulo,
      escenario: contenidoCompleto.escenario,
      codigo_inspeccion: codigoStr,
      pregunta: contenidoCompleto.pregunta,
      opciones: opcionesArr,
      pista: contenidoCompleto.pista,
      explicacion: contenidoCompleto.explicacion,
      puntos: puntosNum,
      contenido: contenidoCompleto,
      actualizado_en: new Date().toISOString()
    };
  };

  const guardarQuestDocente = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!esDocenteOAdmin) return;
    if (!formQuest.titulo.trim() || !formQuest.pregunta.trim() || !formQuest.opcionA.trim() || !formQuest.opcionB.trim()) {
      setAvisoEstadoQuestBD({
        tipo: 'error',
        texto: 'Completa el título, la pregunta y al menos las opciones A y B.'
      });
      return;
    }
    setGuardandoQuestDocente(true);
    setAvisoEstadoQuestBD({ tipo: '', texto: '' });
    try {
      const idFinal = idQuestEditando || `quest-doc-${Date.now()}`;
      const ordenFinal = idQuestEditando
        ? questsActivas.find((q) => q.id === idQuestEditando)?.orden ?? questsActivas.length + 1
        : questsActivas.reduce((max, q) => Math.max(max, Number(q.orden) || 0), 0) + 1;
      const puntosNum = Math.max(10, Number(formQuest.puntos) || 150);

      const opcionesRawForm = [
        { id: 'a', texto: formQuest.opcionA.trim() },
        { id: 'b', texto: formQuest.opcionB.trim() },
        ...(formQuest.opcionC.trim() ? [{ id: 'c', texto: formQuest.opcionC.trim() }] : []),
        ...(formQuest.opcionD.trim() ? [{ id: 'd', texto: formQuest.opcionD.trim() }] : [])
      ];
      const letras = ['a', 'b', 'c', 'd'];
      const opcionesConstruidas = opcionesRawForm.map((op, i) => ({
        id: letras[i],
        texto: op.texto,
        correcta: op.id === formQuest.idCorrecta
      }));
      if (!opcionesConstruidas.some((o) => o.correcta) && opcionesConstruidas[0]) {
        opcionesConstruidas[0].correcta = true;
      }

      const nuevaQuestObj = {
        id: idFinal,
        orden: ordenFinal,
        nivel: formQuest.nivel.trim() || 'Básico',
        puntos: puntosNum,
        titulo: formQuest.titulo.trim(),
        escenario: formQuest.escenario.trim(),
        codigoInspeccion: formQuest.codigoInspeccion.trim(),
        pista: formQuest.pista.trim() || 'Analiza con cuidado el ciclo de vida y las propiedades del widget.',
        pregunta: formQuest.pregunta.trim(),
        opciones: opcionesConstruidas,
        explicacion: formQuest.explicacion.trim() || `¡Respuesta correcta (+${puntosNum} pts)!`
      };

      // Construir lista acumulativa completa (conservando TODAS las quests anteriores + la nueva o editada)
      const listaQuestsAcumulada = idQuestEditando
        ? questsActivas.map((q) => (q.id === idQuestEditando ? nuevaQuestObj : q))
        : [...questsActivas, nuevaQuestObj];

      // Guardar/sincronizar en lote en compaprende_quests para garantizar que ninguna quest previa desaparezca jamás
      const loteFilasBD = listaQuestsAcumulada.map((qItem, idx) => construirFilaQuestParaBD(qItem, idx + 1));

      const respUpsert = await fetch(`${SUPABASE_REST_URL}/compaprende_quests?on_conflict=id`, {
        method: 'POST',
        headers: obtenerHeadersSupabase('resolution=merge-duplicates,return=representation'),
        body: JSON.stringify(loteFilasBD)
      });

      if (!respUpsert.ok) {
        const detalleErr = await respUpsert.text();
        throw new Error(detalleErr || 'No se pudo guardar en compaprende_quests.');
      }

      setQuestsActivas(listaQuestsAcumulada.map((q, idx) => normalizarQuestDesdeBD(q, idx)));
      setMostrarFormQuestDocente(false);
      setIdQuestEditando(null);
      setAvisoEstadoQuestBD({
        tipo: 'ok',
        texto: `✓ Quest guardada en la base de datos (${listaQuestsAcumulada.length} quests activas en total).`
      });
      await cargarQuestsDesdeSupabase();
    } catch (err: any) {
      console.error('Error guardando quest del docente:', err);
      setAvisoEstadoQuestBD({
        tipo: 'error',
        texto: `Error al guardar en base de datos: ${err?.message || 'Verifica tu conexión.'}`
      });
    } finally {
      setGuardandoQuestDocente(false);
    }
  };

  const eliminarQuestDocente = async (idQuest: string) => {
    if (!esDocenteOAdmin) return;
    try {
      await fetch(`${SUPABASE_REST_URL}/compaprende_quests?id=eq.${encodeURIComponent(idQuest)}`, {
        method: 'DELETE',
        headers: obtenerHeadersSupabase('return=minimal')
      });
      setIdQuestConfirmarEliminar(null);
      setQuestsActivas((prev) => prev.filter((q) => q.id !== idQuest));
    } catch (err) {
      console.error('Error eliminando quest:', err);
    }
  };

  // ==========================================================================
  // GESTIÓN DOCENTE MODULAR DE EJEMPLOS (SIMPLE, COMPLEJA Y BLOQUES DE CÓDIGO)
  // El profesor elige libremente cómo estructurar cada ejemplo.
  // ==========================================================================
  const registrarCompletadoEjemploSiAplica = (
    ej: any,
    estadoPreguntaAprobada: boolean,
    estadoBloquesAprobados: boolean
  ) => {
    if (!ej || ejemplosResueltosIds[ej.id]) return false;
    const exigePregunta = ej.tipoPregunta === 'simple' || ej.tipoPregunta === 'compleja';
    const exigeBloques = Boolean(ej.incluirBloques);
    if (exigePregunta && !estadoPreguntaAprobada) return false;
    if (exigeBloques && !estadoBloquesAprobados) return false;
    if (!exigePregunta && !exigeBloques) return false;

    const ptsGanados = Math.max(10, Number(ej.puntos) || 50);
    const nuevosEjMap = { ...ejemplosResueltosIds, [ej.id]: ptsGanados };
    setEjemplosResueltosIds(nuevosEjMap);
    const nuevosPuntos = puntosHistoricosQuests + calcularPuntosEjemplosMap(nuevosEjMap);
    const nuevosAportes = `${cantidadQuestsCorrectas} Quests + ${Object.keys(nuevosEjMap).length} Ejemplos`;
    guardarProgresoUsuarioEnSupabase(nuevosPuntos, nuevosAportes, respuestasQuests, nuevosEjMap);
    return true;
  };

  const abrirNuevoFormularioEjemploDocente = () => {
    setIdEjemploEditando(null);
    setAvisoErrorFormEjemplo('');
    setFormEjemplo({
      unidad: 'Flutter Básico · Layouts',
      nivel: 'Básico',
      tiempoEstimado: '15 min',
      puntos: 50,
      titulo: '',
      contexto: '',
      modoCodigo: 'comparador',
      codigoIncorrecto: '',
      codigoCorrecto: '',
      tipoPregunta: 'simple',
      preguntaGuia: '',
      opcionesSimples: [
        { id: 'a', texto: '' },
        { id: 'b', texto: '' },
        { id: 'c', texto: '' }
      ],
      idOpcionSimpleCorrecta: 'a',
      retroSimpleCorrecta: '¡Correcto! Aplicaste la estructura adecuada.',
      retroSimpleIncorrecta: 'Incorrecto. Revisa el código de referencia y vuelve a analizarlo.',
      preguntaCompleja: '',
      criteriosComplejaTexto: '',
      solucionModeloCompleja: '',
      incluirBloques: true,
      bloquesOrdenados: ['', '', ''],
      bloquesDistractores: [''],
      incluirCorrida: false,
      pasosCorrida: [
        { entrada: 'Inicio de vista', estado: 'Variables inicializadas', salida: 'Árbol de widgets preparado' },
        { entrada: 'Validación lógica', estado: 'Restricciones aplicadas', salida: 'Estado seguro en memoria' },
        { entrada: 'Renderizado final', estado: '60 FPS estables', salida: 'Componente mostrado sin errores' }
      ]
    });
    setMostrarFormEjemploDocente(true);
  };

  const iniciarEdicionEjemploDocente = (ej: any) => {
    if (!esDocenteOAdmin || !ej) return;
    setAvisoErrorFormEjemplo('');
    const letras = ['a', 'b', 'c', 'd'];
    const opcionesExistentes = Array.isArray(ej.opcionesGuia) && ej.opcionesGuia.length >= 2
      ? ej.opcionesGuia.slice(0, 4).map((o: any, idx: number) => ({
          id: letras[idx] || String(o.id),
          texto: String(o.texto || '')
        }))
      : [
          { id: 'a', texto: '' },
          { id: 'b', texto: '' }
        ];
    const idxCorrecta = Array.isArray(ej.opcionesGuia)
      ? Math.max(0, ej.opcionesGuia.findIndex((o: any) => o.esCorrecta))
      : 0;
    const opCorr = ej.opcionesGuia?.[idxCorrecta] || {};
    const opInc = ej.opcionesGuia?.find((o: any) => !o.esCorrecta) || {};

    const ordenIds: string[] = Array.isArray(ej.ordenCorrecto) ? ej.ordenCorrecto : ['b1', 'b2', 'b3'];
    const bloquesReales = ordenIds
      .map((idB) => ej.bloquesDesordenados?.find((b: any) => b.id === idB)?.fragmento || '')
      .filter((s) => s !== undefined);
    const distractores = (ej.bloquesDesordenados || [])
      .filter((b: any) => !ordenIds.includes(b.id))
      .map((b: any) => String(b.fragmento || '').replace(/^\[(INCORRECTO|RIESGO_IA|DISTRACTOR)\]\s*/i, ''));

    setIdEjemploEditando(ej.id);
    setFormEjemplo({
      unidad: ej.unidad || 'Flutter Básico',
      nivel: ej.nivel || 'Básico',
      tiempoEstimado: ej.tiempoEstimado || '15 min',
      puntos: Number(ej.puntos) || 50,
      titulo: ej.titulo || '',
      contexto: ej.contexto || '',
      modoCodigo: ej.modoCodigo || 'comparador',
      codigoIncorrecto: ej.codigoRiesgosoIA || '',
      codigoCorrecto: ej.codigoEticoAuditado || '',
      tipoPregunta: ej.tipoPregunta || 'simple',
      preguntaGuia: ej.preguntaGuia || '',
      opcionesSimples: opcionesExistentes,
      idOpcionSimpleCorrecta: letras[idxCorrecta] || 'a',
      retroSimpleCorrecta: opCorr.retroalimentacion || '¡Respuesta correcta!',
      retroSimpleIncorrecta: opInc.retroalimentacion || 'Respuesta incorrecta.',
      preguntaCompleja: ej.preguntaCompleja || '',
      criteriosComplejaTexto: Array.isArray(ej.criteriosCompleja) ? ej.criteriosCompleja.join(', ') : '',
      solucionModeloCompleja: ej.solucionModeloCompleja || ej.codigoEticoAuditado || '',
      incluirBloques: ej.incluirBloques !== undefined ? Boolean(ej.incluirBloques) : true,
      bloquesOrdenados: bloquesReales.length >= 2 ? bloquesReales : ['', ''],
      bloquesDistractores: distractores.length > 0 ? distractores : [''],
      incluirCorrida: ej.incluirCorrida !== undefined ? Boolean(ej.incluirCorrida) : true,
      pasosCorrida:
        Array.isArray(ej.corridaEnFrio) && ej.corridaEnFrio.length > 0
          ? ej.corridaEnFrio.map((p: any) => ({
              entrada: p.entrada || '',
              estado: p.estado || '',
              salida: p.salida || ''
            }))
          : [{ entrada: 'Paso 1', estado: 'Inicial', salida: 'OK' }]
    });
    setMostrarFormEjemploDocente(true);
  };

  const guardarEjemploDocente = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!esDocenteOAdmin) return;
    setAvisoErrorFormEjemplo('');

    if (!formEjemplo.titulo.trim()) {
      setAvisoErrorFormEjemplo('Ingresa un título para el ejemplo.');
      return;
    }
    if (formEjemplo.tipoPregunta === 'ninguna' && !formEjemplo.incluirBloques) {
      setAvisoErrorFormEjemplo('Activa al menos una actividad evaluable: Respuesta Simple, Respuesta Compleja o Bloques de código para ordenar.');
      return;
    }
    if (formEjemplo.tipoPregunta === 'simple') {
      const opcionesConTexto = formEjemplo.opcionesSimples.filter((o) => o.texto.trim());
      if (!formEjemplo.preguntaGuia.trim() || opcionesConTexto.length < 2) {
        setAvisoErrorFormEjemplo('En Respuesta Simple debes escribir la pregunta y al menos 2 opciones.');
        return;
      }
    }
    if (formEjemplo.tipoPregunta === 'compleja' && !formEjemplo.preguntaCompleja.trim()) {
      setAvisoErrorFormEjemplo('En Respuesta Compleja debes escribir la consigna o reto a desarrollar.');
      return;
    }
    const bloquesLimpios = formEjemplo.bloquesOrdenados.map((b) => b.trim()).filter(Boolean);
    if (formEjemplo.incluirBloques && bloquesLimpios.length < 2) {
      setAvisoErrorFormEjemplo('Agrega al menos 2 bloques de código para que los estudiantes puedan ordenarlos.');
      return;
    }

    setGuardandoEjemploDocente(true);
    try {
      const idFinal = idEjemploEditando || `ej-doc-${Date.now()}`;
      const ordenFinal = idEjemploEditando
        ? ejemplosActivos.find((x) => x.id === idEjemploEditando)?.orden ?? ejemplosActivos.length + 1
        : ejemplosActivos.reduce((max, x) => Math.max(max, Number(x.orden) || 0), 0) + 1;
      const puntosFinal = Math.max(10, Number(formEjemplo.puntos) || 50);

      // Construir opciones simples si aplica
      const letras = ['a', 'b', 'c', 'd'];
      const opcionesFiltradas = formEjemplo.opcionesSimples.filter((o) => o.texto.trim());
      const opcionesGuiaFinal = opcionesFiltradas.map((op, idx) => {
        const esCorr = op.id === formEjemplo.idOpcionSimpleCorrecta;
        return {
          id: letras[idx] || op.id,
          texto: op.texto.trim(),
          esCorrecta: esCorr,
          retroalimentacion: esCorr
            ? formEjemplo.retroSimpleCorrecta.trim() || '¡Respuesta correcta!'
            : formEjemplo.retroSimpleIncorrecta.trim() || 'Respuesta incorrecta.'
        };
      });
      if (opcionesGuiaFinal.length > 0 && !opcionesGuiaFinal.some((o) => o.esCorrecta)) {
        opcionesGuiaFinal[0].esCorrecta = true;
      }

      // Construir bloques de código y mezclarlos de forma determinista para el estudiante
      const ordenCorrectoFinal = bloquesLimpios.map((_, idx) => `b${idx + 1}`);
      const bloquesConEtiqueta = bloquesLimpios.map((frag, idx) => ({
        id: `b${idx + 1}`,
        etiqueta: `CÓDIGO`,
        fragmento: frag
      }));
      const distractoresLimpios = formEjemplo.bloquesDistractores
        .map((d) => d.trim())
        .filter(Boolean)
        .map((frag, idx) => ({
          id: `b_trampa_${idx + 1}`,
          etiqueta: 'DISTRACTOR',
          fragmento: frag.startsWith('[INCORRECTO]') ? frag : `[INCORRECTO] ${frag}`
        }));

      const todosParaMezclar = [...bloquesConEtiqueta, ...distractoresLimpios];
      // Desordenar determinísticamente para que nunca salgan ya ordenados 1..N
      const bloquesDesordenadosFinal = todosParaMezclar
        .map((item, idx) => ({
          item,
          peso: ((idx * 7 + item.fragmento.length * 13 + 3) % 97)
        }))
        .sort((a, b) => a.peso - b.peso)
        .map((x, idx) => ({
          ...x.item,
          etiqueta: x.item.id.startsWith('b_trampa') ? 'DISTRACTOR' : `PIEZA ${idx + 1}`
        }));

      const criteriosLista = formEjemplo.criteriosComplejaTexto
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const contenidoEjemplo = {
        id: idFinal,
        orden: ordenFinal,
        puntos: puntosFinal,
        modoCodigo: formEjemplo.modoCodigo,
        tipoPregunta: formEjemplo.tipoPregunta,
        incluirBloques: formEjemplo.incluirBloques,
        incluirCorrida: formEjemplo.incluirCorrida,
        nivel: formEjemplo.nivel,
        tiempoEstimado: formEjemplo.tiempoEstimado || '15 min',
        unidad: formEjemplo.unidad.trim() || 'Flutter & Bases de Datos',
        titulo: formEjemplo.titulo.trim(),
        contexto: formEjemplo.contexto.trim(),
        codigoRiesgosoIA: formEjemplo.modoCodigo === 'comparador' ? formEjemplo.codigoIncorrecto.trim() : '',
        codigoEticoAuditado: formEjemplo.modoCodigo !== 'ninguno' ? formEjemplo.codigoCorrecto.trim() : '',
        preguntaGuia: formEjemplo.preguntaGuia.trim(),
        opcionesGuia: opcionesGuiaFinal,
        preguntaCompleja: formEjemplo.preguntaCompleja.trim(),
        criteriosCompleja: criteriosLista,
        solucionModeloCompleja: formEjemplo.solucionModeloCompleja.trim(),
        bloquesDesordenados: bloquesDesordenadosFinal,
        ordenCorrecto: ordenCorrectoFinal,
        corridaEnFrio: formEjemplo.pasosCorrida.map((p, idx) => ({
          paso: String(idx + 1),
          entrada: p.entrada || `Paso ${idx + 1}`,
          estado: p.estado || 'En proceso',
          salida: p.salida || 'Completado'
        }))
      };

      // Construir lista acumulativa completa de ejemplos para nunca sobrescribir los existentes
      const listaEjemplosAcumulada = idEjemploEditando
        ? ejemplosActivos.map((ex) => (ex.id === idEjemploEditando ? contenidoEjemplo : ex))
        : [...ejemplosActivos, contenidoEjemplo];

      const loteEjemplosBD = listaEjemplosAcumulada.map((ejItem, idx) => ({
        id: ejItem.id,
        orden: Number(ejItem.orden) || idx + 1,
        unidad: ejItem.unidad,
        titulo: ejItem.titulo,
        contexto: ejItem.contexto,
        puntos: Math.max(10, Number(ejItem.puntos) || 50),
        nivel: ejItem.nivel || 'Básico',
        modo_codigo: ejItem.modoCodigo || 'comparador',
        tipo_pregunta: ejItem.tipoPregunta || 'simple',
        contenido: ejItem,
        actualizado_en: new Date().toISOString()
      }));

      const respEj = await fetch(`${SUPABASE_REST_URL}/compaprende_ejemplos?on_conflict=id`, {
        method: 'POST',
        headers: obtenerHeadersSupabase('resolution=merge-duplicates,return=representation'),
        body: JSON.stringify(loteEjemplosBD)
      });

      if (!respEj.ok) {
        const errTxt = await respEj.text();
        throw new Error(errTxt || 'No se pudo guardar en compaprende_ejemplos.');
      }

      setEjemplosActivos(listaEjemplosAcumulada.map((ej, idx) => normalizarEjemploDesdeBD(ej, idx)));
      if (!idEjemploEditando) {
        setIndiceEjemplo(listaEjemplosAcumulada.length - 1);
      }
      setMostrarFormEjemploDocente(false);
      setIdEjemploEditando(null);
      await cargarEjemplosDesdeSupabase();
    } catch (err: any) {
      console.error('Error guardando ejemplo docente:', err);
      setAvisoErrorFormEjemplo(`No se pudo guardar en la base de datos: ${err?.message || 'Error de red'}`);
    } finally {
      setGuardandoEjemploDocente(false);
    }
  };

  const eliminarEjemploDocente = async (idEj: string) => {
    if (!esDocenteOAdmin) return;
    try {
      await fetch(`${SUPABASE_REST_URL}/compaprende_ejemplos?id=eq.${encodeURIComponent(idEj)}`, {
        method: 'DELETE',
        headers: obtenerHeadersSupabase('return=minimal')
      });
      setIdEjemploConfirmarEliminar(null);
      setIndiceEjemplo(0);
      setEjemplosActivos((prev) => prev.filter((x) => x.id !== idEj));
    } catch (err) {
      console.error('Error eliminando ejemplo:', err);
    }
  };

  // ==========================================================================
  // AVISOS DE INICIO Y TEMÁTICAS DEL FORO (DOCENTE / ADMIN)
  // ==========================================================================
  const cancelarFormularioAvisoDocente = () => {
    setIdAvisoEditando(null);
    setTituloNuevoAviso('');
    setContenidoNuevoAviso('');
    setImportanciaNuevoAviso('informativo');
    setMostrarFormAviso(false);
  };

  const publicarAvisoDocente = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!esDocenteOAdmin || !tituloNuevoAviso.trim() || !contenidoNuevoAviso.trim()) return;
    setGuardandoAviso(true);
    try {
      if (idAvisoEditando !== null) {
        const resp = await fetch(`${SUPABASE_REST_URL}/compaprende_avisos?id=eq.${encodeURIComponent(idAvisoEditando)}`, {
          method: 'PATCH',
          headers: obtenerHeadersSupabase('return=representation'),
          body: JSON.stringify({
            titulo: tituloNuevoAviso.trim(),
            contenido: contenidoNuevoAviso.trim(),
            importancia: importanciaNuevoAviso,
            autor_nombre: usuarioActivo?.nombre || 'Docente'
          })
        });
        if (resp.ok) {
          cancelarFormularioAvisoDocente();
          await cargarAvisosDesdeSupabase();
        }
      } else {
        const resp = await fetch(`${SUPABASE_REST_URL}/compaprende_avisos`, {
          method: 'POST',
          headers: obtenerHeadersSupabase('return=representation'),
          body: JSON.stringify({
            titulo: tituloNuevoAviso.trim(),
            contenido: contenidoNuevoAviso.trim(),
            importancia: importanciaNuevoAviso,
            autor_nombre: usuarioActivo?.nombre || 'Docente',
            autor_correo: usuarioActivo?.correo || '',
            activo: true
          })
        });
        if (resp.ok) {
          cancelarFormularioAvisoDocente();
          await cargarAvisosDesdeSupabase();
        }
      }
    } finally {
      setGuardandoAviso(false);
    }
  };

  const eliminarAvisoDocente = async (idAviso: any) => {
    if (!esDocenteOAdmin) return;
    await fetch(`${SUPABASE_REST_URL}/compaprende_avisos?id=eq.${encodeURIComponent(idAviso)}`, {
      method: 'DELETE',
      headers: obtenerHeadersSupabase('return=minimal')
    });
    setIdAvisoConfirmarQuitar(null);
    setAvisosInicio((prev) => prev.filter((a) => a.id !== idAviso));
  };

  const cancelarFormularioTematicaForo = () => {
    setIdTematicaEditando(null);
    setTituloNuevaTematica('');
    setDescNuevaTematica('');
    setMostrarFormTematica(false);
  };

  const crearTematicaForoDocente = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!esDocenteOAdmin || !tituloNuevaTematica.trim()) return;
    setGuardandoTematica(true);
    try {
      if (idTematicaEditando) {
        const resp = await fetch(
          `${SUPABASE_REST_URL}/compaprende_tematicas_foro?id=eq.${encodeURIComponent(idTematicaEditando)}`,
          {
            method: 'PATCH',
            headers: obtenerHeadersSupabase('return=representation'),
            body: JSON.stringify({
              titulo: tituloNuevaTematica.trim(),
              descripcion: descNuevaTematica.trim() || 'Sala temática administrada por el docente.'
            })
          }
        );
        if (resp.ok) {
          cancelarFormularioTematicaForo();
          await cargarTematicasDesdeSupabase();
        }
      } else {
        const siguienteOrden = tematicasForo.reduce((max, t) => Math.max(max, Number(t.orden) || 0), 0) + 1;
        const nuevoNumero = String(tematicasForo.length + 1).padStart(2, '0');
        const nuevoId = `tematica_${Date.now()}`;
        const resp = await fetch(`${SUPABASE_REST_URL}/compaprende_tematicas_foro`, {
          method: 'POST',
          headers: obtenerHeadersSupabase('return=representation'),
          body: JSON.stringify({
            id: nuevoId,
            numero: nuevoNumero,
            titulo: tituloNuevaTematica.trim(),
            descripcion: descNuevaTematica.trim() || 'Sala temática agregada por el docente.',
            creado_por: usuarioActivo?.nombre || 'Docente',
            orden: siguienteOrden
          })
        });
        if (resp.ok) {
          cancelarFormularioTematicaForo();
          await cargarTematicasDesdeSupabase();
          setTematicaForoActiva(nuevoId);
        }
      }
    } finally {
      setGuardandoTematica(false);
    }
  };

  const eliminarTematicaForoDocente = async (idTematica: string) => {
    if (!esDocenteOAdmin) return;
    await fetch(`${SUPABASE_REST_URL}/compaprende_tematicas_foro?id=eq.${encodeURIComponent(idTematica)}`, {
      method: 'DELETE',
      headers: obtenerHeadersSupabase('return=minimal')
    });
    setIdTematicaConfirmarQuitar(null);
    const restantes = tematicasForo.filter((t) => t.id !== idTematica);
    setTematicasForo(restantes);
    if (tematicaForoActiva === idTematica && restantes.length > 0) {
      setTematicaForoActiva(restantes[0].id);
    }
  };

  // ==========================================================================
  // REGISTRO CON CAPTCHA ANTI-BOTS + CIFRADO DE CONTRASEÑAS Y CÉDULAS
  // ==========================================================================
  const manejarRegistro = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlertaAcceso({ tipo: '', texto: '' });

    const nombreLimpio = nombre.trim();
    const cedulaEntrada = cedula.trim().toUpperCase();
    const digitosCedula = extraerDigitosCedula(cedulaEntrada);
    const correoLimpio = correo.trim().toLowerCase();

    if (!nombreLimpio || !cedulaEntrada || !correoLimpio || !clave || !confirmarClave) {
      setAlertaAcceso({ tipo: 'error', texto: 'Todos los campos son obligatorios para completar el registro.' });
      return;
    }
    if (!captchaValido || Date.now() - tiempoAperturaRegistroRef.current < 1000) {
      setAlertaAcceso({
        tipo: 'error',
        texto: 'Debes completar correctamente la verificación anti-bots (CAPTCHA) antes de registrarte.'
      });
      setSemillaCaptcha((s) => s + 1);
      return;
    }
    if (nombreLimpio.length < 3) {
      setAlertaAcceso({ tipo: 'error', texto: 'Ingresa tu nombre y apellido válidos (mínimo 3 caracteres).' });
      return;
    }
    const regexCedula = /^[VEJ]-?\d{1,3}(\.?\d{3}){1,2}$|^[VEJ]?-?\d{6,9}$/i;
    if (!regexCedula.test(cedulaEntrada) || digitosCedula.length < 6 || digitosCedula.length > 9) {
      setAlertaAcceso({ tipo: 'error', texto: 'Formato de cédula inválido. Ingresa entre 6 y 9 dígitos (ej. V-29.412.880).' });
      return;
    }
    const regexCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!regexCorreo.test(correoLimpio)) {
      setAlertaAcceso({ tipo: 'error', texto: 'Ingresa una dirección de correo electrónico válida.' });
      return;
    }
    if (clave.length < 6) {
      setAlertaAcceso({ tipo: 'error', texto: 'La contraseña debe tener al menos 6 caracteres.' });
      return;
    }
    if (clave !== confirmarClave) {
      setAlertaAcceso({ tipo: 'error', texto: 'Las contraseñas ingresadas no coinciden.' });
      return;
    }

    setCargandoAuth(true);
    try {
      const respExiste = await fetch(`${SUPABASE_REST_URL}/compaprende_usuarios?select=id,correo,cedula`, {
        method: 'GET',
        headers: obtenerHeadersSupabase()
      });
      if (!respExiste.ok) throw new Error('Error verificando disponibilidad.');
      const existentes = await respExiste.json();
      const blindNuevo = obtenerIndiceCiegoCedula(cedulaEntrada);

      if (Array.isArray(existentes)) {
        const correoDuplicado = existentes.some((u) => String(u.correo || '').trim().toLowerCase() === correoLimpio);
        const cedulaDuplicada = existentes.some((u) => obtenerIndiceCiegoCedula(u.cedula) === blindNuevo);

        if (correoDuplicado || cedulaDuplicada) {
          setAlertaAcceso({
            tipo: 'error',
            texto: correoDuplicado && cedulaDuplicada
              ? 'Registro rechazado: Tanto el correo como la cédula ya pertenecen a cuentas registradas.'
              : correoDuplicado
              ? 'Registro rechazado: Este correo electrónico ya se encuentra registrado.'
              : 'Registro rechazado: Esta cédula de identidad ya está asignada a otra cuenta.'
          });
          setSemillaCaptcha((s) => s + 1);
          setCargandoAuth(false);
          return;
        }
      }

      // Cifrar tanto la cédula como la contraseña antes de transmitir y guardar en la BD
      const cedulaCifrada = cifrarCedulaUsuario(cedulaEntrada);
      const claveCifrada = cifrarClaveUsuario(clave);
      const hoyRegistro = obtenerFechaCaracasYYYYMMDD(0);

      const esSolicitudAdmin = rolRegistroSeleccionado === 'admin';
      const payloadNuevoUsuario = {
        nombre: nombreLimpio,
        cedula: cedulaCifrada,
        correo: correoLimpio,
        clave: claveCifrada,
        rol: esSolicitudAdmin ? 'admin' : 'usuario',
        materia: esSolicitudAdmin ? 'Administración General · Codethics' : 'Programación III (Flutter y BD Básica)',
        puntos: 0,
        racha_dias: 1,
        mejor_racha: 1,
        ultima_fecha_racha: hoyRegistro,
        aportes: esSolicitudAdmin ? 'Administrador Verificado 2FA' : '0 Quests + 0 Ejemplos',
        quests_resueltas: {},
        ejemplos_resueltos: {}
      };

      // Si intenta registrarse como Administrador, NO crear aún en BD: exigir validación en 2 pasos enviada a fernandobeltran1011@gmail.com
      if (esSolicitudAdmin) {
        const envio = await solicitarCodigo2FAAdmin();
        setDesafioAdmin2FA({
          origen: 'registro',
          payloadNuevoAdmin: payloadNuevoUsuario,
          correoMostrar: correoLimpio,
          creadoEn: Date.now()
        });
        setCodigoEntrada2FA('');
        setSegundosCooldown2FA(60);
        setAlertaAcceso({
          tipo: 'exito',
          texto: `🛡️ Paso 2 de 2: ${envio.mensaje}`
        });
        setCargandoAuth(false);
        return;
      }

      const respInsert = await fetch(`${SUPABASE_REST_URL}/compaprende_usuarios`, {
        method: 'POST',
        headers: obtenerHeadersSupabase('return=representation'),
        body: JSON.stringify(payloadNuevoUsuario)
      });

      if (!respInsert.ok) {
        const detalleError = await respInsert.text();
        setSemillaCaptcha((s) => s + 1);
        if (/correo/i.test(detalleError)) {
          setAlertaAcceso({ tipo: 'error', texto: 'Este correo electrónico ya está registrado en la base de datos.' });
          setCargandoAuth(false);
          return;
        }
        if (/cedula/i.test(detalleError)) {
          setAlertaAcceso({ tipo: 'error', texto: 'Esta cédula de identidad ya está registrada en la base de datos.' });
          setCargandoAuth(false);
          return;
        }
        throw new Error(detalleError);
      }

      const insertado = await respInsert.json();
      const nuevoUsuarioDB = Array.isArray(insertado) && insertado[0] ? insertado[0] : { id: Date.now(), ...payloadNuevoUsuario };
      setUsuarios((prev) => [...prev, nuevoUsuarioDB]);
      setVistaAcceso('login');
      setNombre('');
      setCedula('');
      setClave('');
      setConfirmarClave('');
      setSemillaCaptcha((s) => s + 1);
      setAlertaAcceso({
        tipo: 'exito',
        texto: '¡Cuenta creada con contraseña y cédula cifradas! Ahora inicia sesión con tu correo y contraseña.'
      });
    } catch (err) {
      console.error('Error en registro:', err);
      setAlertaAcceso({ tipo: 'error', texto: 'No se pudo completar el registro. Intenta nuevamente.' });
    } finally {
      setCargandoAuth(false);
    }
  };

  const manejarLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlertaAcceso({ tipo: '', texto: '' });
    const correoLimpio = correo.trim().toLowerCase();

    if (!correoLimpio || !clave) {
      setAlertaAcceso({ tipo: 'error', texto: 'Ingresa tu correo electrónico y tu contraseña.' });
      return;
    }

    setCargandoAuth(true);
    try {
      const resp = await fetch(
        `${SUPABASE_REST_URL}/compaprende_usuarios?correo=ilike.${encodeURIComponent(correoLimpio)}&select=*`,
        { method: 'GET', headers: obtenerHeadersSupabase() }
      );
      if (!resp.ok) throw new Error('Error consultando credenciales.');
      const resultados = await resp.json();

      if (!Array.isArray(resultados) || resultados.length === 0) {
        setAlertaAcceso({
          tipo: 'error',
          texto: `El correo "${correoLimpio}" no está registrado. Crea tu cuenta primero en la pestaña "Crear cuenta".`
        });
        setCargandoAuth(false);
        return;
      }

      const usuarioDB = resultados[0];
      if (!verificarClaveUsuario(clave, usuarioDB.clave)) {
        setAlertaAcceso({ tipo: 'error', texto: 'Contraseña incorrecta. Verifica tus datos e intenta de nuevo.' });
        setCargandoAuth(false);
        return;
      }

      // Si existía un registro legado sin cifrar, migrarlo automáticamente a formato cifrado
      const requiereMigrarClave = !String(usuarioDB.clave || '').startsWith('sha256$');
      const requiereMigrarCedula = usuarioDB.cedula && !String(usuarioDB.cedula).startsWith('ced_enc$');
      if (requiereMigrarClave || requiereMigrarCedula) {
        const patchSeguridad: any = {};
        if (requiereMigrarClave) patchSeguridad.clave = cifrarClaveUsuario(clave);
        if (requiereMigrarCedula) patchSeguridad.cedula = cifrarCedulaUsuario(usuarioDB.cedula);
        try {
          await fetch(`${SUPABASE_REST_URL}/compaprende_usuarios?id=eq.${encodeURIComponent(usuarioDB.id)}`, {
            method: 'PATCH',
            headers: obtenerHeadersSupabase('return=minimal'),
            body: JSON.stringify(patchSeguridad)
          });
          Object.assign(usuarioDB, patchSeguridad);
        } catch {}
      }

      // Si la cuenta es de rol 'admin', exigir obligatoriamente Verificación en 2 Pasos enviada a fernandobeltran1011@gmail.com
      if (String(usuarioDB.rol || '').toLowerCase() === 'admin') {
        const envio = await solicitarCodigo2FAAdmin();
        setDesafioAdmin2FA({
          origen: 'login',
          usuarioDB,
          correoMostrar: usuarioDB.correo,
          creadoEn: Date.now()
        });
        setCodigoEntrada2FA('');
        setClave('');
        setSegundosCooldown2FA(60);
        setAlertaAcceso({
          tipo: 'exito',
          texto: `🛡️ Verificación en 2 pasos requerida: ${envio.mensaje}`
        });
        setCargandoAuth(false);
        return;
      }

      const usuarioConRacha = await sincronizarRachaUsuarioEnBD(usuarioDB);
      const qGuardadas = usuarioConRacha.quests_resueltas && typeof usuarioConRacha.quests_resueltas === 'object' ? usuarioConRacha.quests_resueltas : {};
      const ejGuardados = usuarioConRacha.ejemplos_resueltos && typeof usuarioConRacha.ejemplos_resueltos === 'object' ? usuarioConRacha.ejemplos_resueltos : {};
      const ptsEj = calcularPuntosEjemplosMap(ejGuardados);
      const ptsQ = Math.max(0, (Number(usuarioConRacha.puntos) || 0) - ptsEj);

      setRespuestasQuests(qGuardadas);
      setEjemplosResueltosIds(ejGuardados);
      setPuntosHistoricosQuests(ptsQ);
      setUsuarioActivo(usuarioConRacha);
      setClave('');

      await Promise.all([
        cargarUsuariosDesdeSupabase(),
        cargarQuestsDesdeSupabase(),
        cargarEjemplosDesdeSupabase(),
        cargarForoDesdeSupabase(usuarioConRacha.correo),
        cargarAvisosDesdeSupabase(),
        cargarTematicasDesdeSupabase()
      ]);
    } catch (err: any) {
      console.error('Error en login:', err);
      setAlertaAcceso({
        tipo: 'error',
        texto: err?.message || 'No fue posible iniciar sesión. Verifica tu conexión.'
      });
    } finally {
      setCargandoAuth(false);
    }
  };

  const completarAccesoAdminVerificado = async (authUidVerificado: string, datosDesafio = desafioAdmin2FA) => {
    if (!datosDesafio) return;
    const tsAhora = Date.now();

    if (datosDesafio.origen === 'registro' && datosDesafio.payloadNuevoAdmin) {
      const payloadAdmin = datosDesafio.payloadNuevoAdmin;
      const respIns = await fetch(`${SUPABASE_REST_URL}/compaprende_usuarios`, {
        method: 'POST',
        headers: obtenerHeadersSupabase('return=representation'),
        body: JSON.stringify(payloadAdmin)
      });
      if (!respIns.ok) {
        const errDetalle = await respIns.text();
        throw new Error(errDetalle || 'No se pudo registrar la cuenta de Administrador en la base de datos.');
      }
      const filasIns = await respIns.json();
      const filaCreada = Array.isArray(filasIns) && filasIns[0] ? filasIns[0] : { id: Date.now(), ...payloadAdmin };
      const sello = generarSelloSesionAdmin2FA(filaCreada.correo, tsAhora, authUidVerificado);
      const adminConSello = {
        ...filaCreada,
        verificado_2fa_ts: tsAhora,
        verificado_2fa_uid: authUidVerificado,
        sello_2fa: sello
      };
      setUsuarios((prev) => [...prev, filaCreada]);
      setDesafioAdmin2FA(null);
      setCodigoEntrada2FA('');
      setNombre('');
      setCedula('');
      setClave('');
      setConfirmarClave('');
      setRolRegistroSeleccionado('usuario');
      setRespuestasQuests({});
      setEjemplosResueltosIds({});
      setPuntosHistoricosQuests(0);
      setUsuarioActivo(adminConSello);
      await Promise.all([
        cargarUsuariosDesdeSupabase(),
        cargarQuestsDesdeSupabase(),
        cargarEjemplosDesdeSupabase(),
        cargarForoDesdeSupabase(adminConSello.correo),
        cargarAvisosDesdeSupabase(),
        cargarTematicasDesdeSupabase()
      ]);
      return;
    }

    if (datosDesafio.origen === 'login' && datosDesafio.usuarioDB) {
      const usuarioConRacha = await sincronizarRachaUsuarioEnBD(datosDesafio.usuarioDB);
      const sello = generarSelloSesionAdmin2FA(usuarioConRacha.correo, tsAhora, authUidVerificado);
      const adminAutenticado = {
        ...usuarioConRacha,
        verificado_2fa_ts: tsAhora,
        verificado_2fa_uid: authUidVerificado,
        sello_2fa: sello
      };
      const qGuardadas =
        adminAutenticado.quests_resueltas && typeof adminAutenticado.quests_resueltas === 'object'
          ? adminAutenticado.quests_resueltas
          : {};
      const ejGuardados =
        adminAutenticado.ejemplos_resueltos && typeof adminAutenticado.ejemplos_resueltos === 'object'
          ? adminAutenticado.ejemplos_resueltos
          : {};
      const ptsEj = calcularPuntosEjemplosMap(ejGuardados);
      const ptsQ = Math.max(0, (Number(adminAutenticado.puntos) || 0) - ptsEj);

      setDesafioAdmin2FA(null);
      setCodigoEntrada2FA('');
      setRespuestasQuests(qGuardadas);
      setEjemplosResueltosIds(ejGuardados);
      setPuntosHistoricosQuests(ptsQ);
      setUsuarioActivo(adminAutenticado);
      await Promise.all([
        cargarUsuariosDesdeSupabase(),
        cargarQuestsDesdeSupabase(),
        cargarEjemplosDesdeSupabase(),
        cargarForoDesdeSupabase(adminAutenticado.correo),
        cargarAvisosDesdeSupabase(),
        cargarTematicasDesdeSupabase()
      ]);
    }
  };

  // Si el propietario hizo clic directo en el enlace del correo enviado a fernandobeltran1011@gmail.com y volvió con #access_token o ?token_hash
  useEffect(() => {
    if (typeof window === 'undefined' || !desafioAdmin2FA) return;
    const hashActual = window.location.hash || '';
    const searchActual = window.location.search || '';
    if (!hashActual.includes('access_token=') && !searchActual.includes('token_hash=') && !searchActual.includes('token=')) {
      return;
    }
    const urlCompleta = window.location.href;
    (async () => {
      setVerificando2FA(true);
      try {
        const resVer = await verificarCodigoOEnlace2FAAdmin(urlCompleta);
        if (resVer.valido && resVer.authUid) {
          window.history.replaceState({}, document.title, window.location.pathname);
          await completarAccesoAdminVerificado(resVer.authUid, desafioAdmin2FA);
        }
      } catch (err) {
        console.error('Error procesando retorno automático 2FA:', err);
      } finally {
        setVerificando2FA(false);
      }
    })();
  }, []);

  const confirmarDesafio2FAAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!desafioAdmin2FA) return;
    setAlertaAcceso({ tipo: '', texto: '' });
    setVerificando2FA(true);
    try {
      const resultado = await verificarCodigoOEnlace2FAAdmin(codigoEntrada2FA);
      if (!resultado.valido || !resultado.authUid) {
        setAlertaAcceso({
          tipo: 'error',
          texto: resultado.errorMsg || 'El código ingresado no es válido o expiró.'
        });
        return;
      }
      await completarAccesoAdminVerificado(resultado.authUid, desafioAdmin2FA);
    } catch (err: any) {
      setAlertaAcceso({
        tipo: 'error',
        texto: err?.message || 'Error al completar la validación en 2 pasos.'
      });
    } finally {
      setVerificando2FA(false);
    }
  };

  const reenviarCodigoDesafio2FAAdmin = async () => {
    if (segundosCooldown2FA > 0 || reenviando2FA) return;
    setReenviando2FA(true);
    setAlertaAcceso({ tipo: '', texto: '' });
    try {
      const envio = await solicitarCodigo2FAAdmin();
      setSegundosCooldown2FA(60);
      setAlertaAcceso({
        tipo: 'exito',
        texto: envio.mensaje
      });
    } catch (err: any) {
      setAlertaAcceso({
        tipo: 'error',
        texto: err?.message || 'No fue posible reenviar el código.'
      });
    } finally {
      setReenviando2FA(false);
    }
  };

  // Tour Interactivo con Driver.js (Sin apartado de Noticias ni IA)
  const iniciarTourDriverJS = () => {
    const createDriver = (window as any)?.driver?.js?.driver;
    if (!createDriver) return;
    if (driverTourRef.current) {
      try {
        driverTourRef.current.destroy();
      } catch {}
    }

    const definicionPasos = [
      {
        seccion: 'principal',
        element: '#tour-bienvenida',
        popover: {
          title: '1. Portal Estudiantil Codethics',
          description: 'Bienvenido a tu comunidad de Ingeniería de Sistemas. Aquí conectas teoría, práctica, foro colaborativo y retos evaluados por tu docente.',
          side: 'bottom',
          align: 'start'
        }
      },
      {
        seccion: 'principal',
        element: '#tour-header-perfil',
        popover: {
          title: '2. Puntos, Racha Diaria y Mi Espacio',
          description: 'En la barra superior ves tus puntos acumulados, tu racha de días consecutivos conectado y tu perfil con cédula cifrada.',
          side: 'bottom',
          align: 'end'
        }
      },
      {
        seccion: 'principal',
        element: '#tour-accesos-rapidos',
        popover: {
          title: '3. Aprender Haciendo',
          description: 'Salta directo a los Ejemplos interactivos y a las Quests publicadas por el profesor.',
          side: 'bottom',
          align: 'center'
        }
      },
      {
        seccion: 'principal',
        element: '#tour-leaderboard',
        popover: {
          title: '4. Leaderboard en Tiempo Real',
          description: 'Consulta la clasificación de estudiantes según las Quests y Ejemplos resueltos.',
          side: 'top',
          align: 'center'
        }
      },
      {
        seccion: 'ejemplos',
        element: '#tour-seccion-ejemplos',
        popover: {
          title: '5. Ejemplos Prácticos Paso a Paso',
          description: 'Analiza los casos creados por el docente, responde con el botón obligatorio «RESPONDER», ordena los bloques (+50 pts) y revisa la corrida en frío.',
          side: 'top',
          align: 'center'
        }
      },
      {
        seccion: 'quests',
        element: '#tour-seccion-quests',
        popover: {
          title: '6. Quests y Progreso',
          description: 'Resuelve los retos publicados por el profesor para subir de nivel y sumar puntos en el ranking.',
          side: 'top',
          align: 'center'
        }
      },
      {
        seccion: 'foro',
        element: '#tour-seccion-foro',
        popover: {
          title: '7. Foro Estudiantil',
          description: 'Comparte dudas, fragmentos de código Dart/SQL y respuestas por temáticas.',
          side: 'top',
          align: 'center'
        }
      }
    ];

    setSeccionActiva('principal');
    setMenuEngranajeAbierto(false);

    let driverInstance: any = null;
    const irAPaso = (idx: number) => {
      if (idx < 0 || idx >= definicionPasos.length) {
        if (driverInstance) driverInstance.destroy();
        return;
      }
      setSeccionActiva(definicionPasos[idx].seccion);
      setTimeout(() => {
        if (driverInstance) driverInstance.drive(idx);
      }, 110);
    };

    driverInstance = createDriver({
      showProgress: true,
      animate: true,
      smoothScroll: true,
      allowClose: true,
      overlayColor: 'rgba(23, 29, 53, 0.72)',
      stagePadding: 8,
      stageRadius: 12,
      popoverClass: 'compaprende-driver-popover',
      nextBtnText: 'Siguiente →',
      prevBtnText: '← Anterior',
      doneBtnText: '¡Listo!',
      progressText: 'Paso {{current}} de {{total}}',
      onNextClick: () => {
        const actual = driverInstance.getActiveIndex() ?? 0;
        if (actual + 1 < definicionPasos.length) irAPaso(actual + 1);
        else driverInstance.destroy();
      },
      onPrevClick: () => {
        const actual = driverInstance.getActiveIndex() ?? 0;
        if (actual - 1 >= 0) irAPaso(actual - 1);
      },
      steps: definicionPasos
    });

    driverTourRef.current = driverInstance;
    setTimeout(() => driverInstance.drive(0), 120);
  };

  // Foro Chat
  const publicarMensajeForo = async (texto: string, codigo: string, limpiarCampos: () => void) => {
    if (!texto.trim()) return;
    const horaActual = new Date().toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' });
    const etiquetaRolForo =
      rolUsuarioActual === 'docente'
        ? 'Docente de Programación III'
        : rolUsuarioActual === 'admin'
        ? 'Administrador Codethics'
        : 'Estudiante de Programación III';
    const nuevoMensaje = {
      id: 'm-' + Date.now(),
      autor: usuarioActivo ? usuarioActivo.nombre : 'Estudiante',
      autorCorreo: usuarioActivo ? usuarioActivo.correo : '',
      rol: etiquetaRolForo,
      hora: horaActual,
      esPropio: true,
      mensaje: texto.trim(),
      codigo: codigo.trim(),
      notaAdministrada: '',
      respuestas: []
    };

    setMensajesForo((prev) => ({
      ...prev,
      [tematicaForoActiva]: [...(prev[tematicaForoActiva] || []), nuevoMensaje]
    }));
    limpiarCampos();

    try {
      await fetch(`${SUPABASE_REST_URL}/compaprende_foro`, {
        method: 'POST',
        headers: obtenerHeadersSupabase('return=representation'),
        body: JSON.stringify({
          id: nuevoMensaje.id,
          tematica: tematicaForoActiva,
          autor: nuevoMensaje.autor,
          autor_correo: nuevoMensaje.autorCorreo,
          rol: nuevoMensaje.rol,
          hora: nuevoMensaje.hora,
          mensaje: nuevoMensaje.mensaje,
          codigo: nuevoMensaje.codigo,
          nota_administrada: '',
          respuestas: []
        })
      });
      await cargarForoDesdeSupabase(usuarioActivo?.correo || '');
    } catch (err) {
      console.error('Error publicando en foro:', err);
    }
  };

  const enviarRespuestaForo = async (idMensaje: string) => {
    if (!textoRespuesta.trim()) return;
    const horaActual = new Date().toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' });
    const nuevaResp = {
      id: 'r-' + Date.now(),
      autor: usuarioActivo ? usuarioActivo.nombre : 'Estudiante',
      hora: horaActual,
      texto: textoRespuesta.trim(),
      codigo: mostrarCodigoRespuesta ? codigoRespuesta.trim() : ''
    };
    const mensajeActual = (mensajesForo[tematicaForoActiva] || []).find((m) => m.id === idMensaje);
    const nuevasRespuestas = [...(mensajeActual?.respuestas || []), nuevaResp];

    setMensajesForo((prev) => ({
      ...prev,
      [tematicaForoActiva]: (prev[tematicaForoActiva] || []).map((m) =>
        m.id === idMensaje ? { ...m, respuestas: nuevasRespuestas } : m
      )
    }));
    setIdComentarioRespondiendo(null);
    setTextoRespuesta('');
    setCodigoRespuesta('');
    setMostrarCodigoRespuesta(false);

    try {
      await fetch(`${SUPABASE_REST_URL}/compaprende_foro?id=eq.${encodeURIComponent(idMensaje)}`, {
        method: 'PATCH',
        headers: obtenerHeadersSupabase('return=representation'),
        body: JSON.stringify({ respuestas: nuevasRespuestas })
      });
    } catch {}
  };

  const guardarNotaAdministrada = async (idMensaje: string) => {
    const notaLimpia = textoAdministrarNota.trim();
    setMensajesForo((prev) => ({
      ...prev,
      [tematicaForoActiva]: (prev[tematicaForoActiva] || []).map((m) =>
        m.id === idMensaje ? { ...m, notaAdministrada: notaLimpia } : m
      )
    }));
    setIdComentarioAdministrando(null);
    setTextoAdministrarNota('');
    try {
      await fetch(`${SUPABASE_REST_URL}/compaprende_foro?id=eq.${encodeURIComponent(idMensaje)}`, {
        method: 'PATCH',
        headers: obtenerHeadersSupabase('return=representation'),
        body: JSON.stringify({ nota_administrada: notaLimpia })
      });
    } catch {}
  };

  const manejarClicEasterEgg2026 = () => {
    if (timerEasterEggRef.current) clearTimeout(timerEasterEggRef.current);
    const nuevo = clics2026 + 1;
    if (nuevo >= 18) {
      setClics2026(0);
      window.open('https://www.youtube.com/watch?v=vHSNZK4Je-Y', '_blank', 'noopener,noreferrer');
    } else {
      setClics2026(nuevo);
      timerEasterEggRef.current = setTimeout(() => setClics2026(0), 2500);
    }
  };

  // ==========================================================================
  // CÁLCULO DE PUNTOS, NIVEL, RACHA Y LEADERBOARD CON CÉDULAS PROTEGIDAS
  // ==========================================================================
  const puntosEjemplos = calcularPuntosEjemplosMap(ejemplosResueltosIds);
  const puntosQuests = puntosHistoricosQuests + puntosEjemplos;

  const cantidadQuestsCorrectasVisibles = Object.entries(respuestasQuests).filter(([idQ, resp]) => {
    const q = questsActivas.find((item) => item.id === idQ);
    const op = q?.opciones?.find((o: any) => o.id === resp);
    return Boolean(op?.correcta);
  }).length;
  const cantidadQuestsCorrectas = Math.max(cantidadQuestsCorrectasVisibles, Math.round(puntosHistoricosQuests / 150));
  const aportesUsuarioActual = `${cantidadQuestsCorrectas} Quests + ${Object.keys(ejemplosResueltosIds).length} Ejemplos`;

  const rachaDiasActual = Math.max(1, Number(usuarioActivo?.racha_dias) || 1);
  const mejorRachaActual = Math.max(rachaDiasActual, Number(usuarioActivo?.mejor_racha) || 1);

  // Nivel progresivo cada 500 pts (exactamente como en el diseño Figma: NIVEL 01..99 y barra / 500 pts)
  const nivelActualNumero = Math.floor(puntosQuests / 500) + 1;
  const etiquetaNivelFigma = `NIVEL ${String(nivelActualNumero).padStart(2, '0')}`;
  const metaSiguienteNivel = nivelActualNumero * 500;
  const puntosFaltantesNivel = Math.max(0, metaSiguienteNivel - puntosQuests);
  const porcentajeBarraNivel = Math.min(100, Math.round(((puntosQuests % 500) / 500) * 100));
  const questsPendientesCount = questsActivas.filter((q) => !respuestasQuests[q.id]).length;

  const baseRankingUsuarios = usuarios.length > 0 ? usuarios : LEADERBOARD_ESTUDIANTES_BASE;
  const listaLeaderboardOrdenada = [
    ...baseRankingUsuarios
      .filter(
        (u) =>
          (!u.rol || String(u.rol).toLowerCase() === 'usuario') &&
          (!usuarioActivo || u.correo?.toLowerCase() !== usuarioActivo.correo?.toLowerCase())
      )
      .map((u) => ({
        id: u.id || u.correo || u.nombre,
        nombre: u.nombre,
        cedulaMostrar: enmascararCedulaPublica(u.cedula, esAdmin),
        racha: Math.max(1, Number(u.racha_dias) || Number(u.racha) || 1),
        aportes: String(u.aportes || '0 Quests + 0 Ejemplos').replace(/\s*IA\b/g, ''),
        puntos: Number(u.puntos) || 0,
        esUsuarioActual: false
      })),
    ...(usuarioActivo && rolUsuarioActual === 'usuario'
      ? [
          {
            id: usuarioActivo.id || 'usuario-activo',
            nombre: usuarioActivo.nombre,
            cedulaMostrar: descifrarCedulaUsuario(usuarioActivo.cedula),
            racha: rachaDiasActual,
            aportes: aportesUsuarioActual,
            puntos: puntosQuests,
            esUsuarioActual: true
          }
        ]
      : [])
  ].sort((a, b) => b.puntos - a.puntos);

  const tema = {
    tarjeta: modoNoche ? '#161b30' : '#ffffff',
    tarjetaSecundaria: modoNoche ? '#1d233d' : '#fafafd',
    textoPrincipal: modoNoche ? '#f3f5fc' : '#171d35',
    textoSecundario: modoNoche ? '#9da5c0' : '#6a7187',
    borde: modoNoche ? '#283152' : '#e7e9f2'
  };

  // Validaciones reactivas en vivo de Correo y Cédula (mediante Blind Index cifrado)
  const digitosCedulaEnVivo = extraerDigitosCedula(cedula);
  const blindCedulaEnVivo = digitosCedulaEnVivo.length >= 6 ? obtenerIndiceCiegoCedula(cedula) : '';
  const cedulaYaRegistradaEnVivo = Boolean(
    blindCedulaEnVivo && usuarios.some((u) => obtenerIndiceCiegoCedula(u.cedula) === blindCedulaEnVivo)
  );
  const correoLimpioEnVivo = correo.trim().toLowerCase();
  const formatoCorreoValidoEnVivo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoLimpioEnVivo);
  const correoYaRegistradoEnVivo = Boolean(
    correoLimpioEnVivo.length >= 4 &&
      usuarios.some((u) => String(u.correo || '').trim().toLowerCase() === correoLimpioEnVivo)
  );
  const clavesNoCoincidenEnVivo = confirmarClave.length > 0 && clave !== confirmarClave;
  const bloqueoFormularioRegistro =
    cargandoAuth ||
    !captchaValido ||
    cedulaYaRegistradaEnVivo ||
    correoYaRegistradoEnVivo ||
    clavesNoCoincidenEnVivo;

  // Resultados de búsqueda rápida en la barra superior (⌘K) — Ejemplos, Quests y Foro (Sin Noticias)
  const terminoBusqueda = busquedaGlobalTop.trim().toLowerCase();
  const resultadosBusquedaRapida =
    terminoBusqueda.length >= 2
      ? [
          ...ejemplosActivos
            .filter((ej) => `${ej.titulo} ${ej.unidad} ${ej.contexto}`.toLowerCase().includes(terminoBusqueda))
            .slice(0, 3)
            .map((ej, idx) => ({
              id: `b-ej-${ej.id}`,
              tipo: 'Ejemplo',
              titulo: ej.titulo,
              sub: ej.unidad,
              accion: () => {
                const pos = ejemplosActivos.findIndex((x) => x.id === ej.id);
                if (pos >= 0) setIndiceEjemplo(pos);
                cambiarSeccionConTransicion('ejemplos');
              }
            })),
          ...questsActivas
            .filter((q) => `${q.titulo} ${q.nivel} ${q.escenario}`.toLowerCase().includes(terminoBusqueda))
            .slice(0, 3)
            .map((q) => ({
              id: `b-q-${q.id}`,
              tipo: 'Quest',
              titulo: q.titulo,
              sub: `+${q.puntos} pts · ${q.nivel}`,
              accion: () => cambiarSeccionConTransicion('quests')
            })),
          ...tematicasForo
            .filter((t) => `${t.titulo} ${t.descripcion}`.toLowerCase().includes(terminoBusqueda))
            .slice(0, 2)
            .map((t) => ({
              id: `b-f-${t.id}`,
              tipo: 'Foro',
              titulo: t.titulo,
              sub: t.descripcion,
              accion: () => {
                setTematicaForoActiva(t.id);
                cambiarSeccionConTransicion('foro');
              }
            }))
        ]
      : [];

  // Conversaciones recientes aplanadas para la tarjeta "La duda de uno, el avance de todos." en Inicio
  const conversacionesRecientesHome = Object.entries(mensajesForo)
    .flatMap(([idTem, lista]) => {
      const metaTem = tematicasForo.find((t) => t.id === idTem);
      return (lista || []).map((m) => ({
        ...m,
        idTematica: idTem,
        nombreTematica: (metaTem?.titulo || 'COMUNIDAD').toUpperCase()
      }));
    })
    .slice(-2)
    .reverse();

  // ==========================================================================
  // VISTA 1: ACCESO AL PORTAL (ESTÉTICA FIGMA + CAPTCHA ANTI-BOTS + CIFRADO)
  // ==========================================================================
  if (!usuarioActivo) {
    return (
      <div
        data-theme="light"
        style={{
          minHeight: '100vh',
          backgroundColor: '#f6f7fb',
          color: '#171d35',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between'
        }}
      >
        <style>{`
          .nexo-auth-card .label {
            color: #171d35 !important;
            font-size: 0.78rem !important;
            font-weight: 600 !important;
            margin-bottom: 0.3rem !important;
          }
          .nexo-auth-card .input {
            background-color: #f6f7fb !important;
            color: #171d35 !important;
            border: 1px solid #e7e9f2 !important;
            border-radius: 10px !important;
            font-weight: 500;
            box-shadow: none !important;
            height: 2.65rem;
          }
          .nexo-auth-card .input:focus {
            background-color: #ffffff !important;
            border-color: #5146e5 !important;
            box-shadow: 0 0 0 3px rgba(81, 70, 229, 0.14) !important;
          }
          .nexo-auth-card .input.is-danger {
            border-color: #dc2626 !important;
            background-color: #fef2f2 !important;
          }
          .nexo-auth-card .input.is-success {
            border-color: #465f23 !important;
          }
        `}</style>

        {/* Barra superior de bienvenida estilo Figma */}
        <header
          className="nexo-auth-header"
          style={{
            backgroundColor: '#ffffff',
            borderBottom: '1px solid #e8eaf2',
            minHeight: '76px',
            padding: '12px 32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <img
              src="/favicon-codethics.png"
              alt="Codethics"
              width={36}
              height={36}
              style={{ width: '36px', height: '36px', borderRadius: '9px', objectFit: 'contain' }}
            />
            <div>
              <div style={{ fontSize: '22px', fontWeight: 800, color: '#171d35', lineHeight: 1.1, letterSpacing: '-0.5px' }}>
                Codethics
              </div>
              <div style={{ fontSize: '9.5px', fontWeight: 600, color: '#6a7187', letterSpacing: '0.6px', marginTop: '2px' }}>
                INGENIERÍA DE SISTEMAS · UNIMAR
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span
              style={{
                backgroundColor: '#f0eeff',
                color: '#5146e5',
                padding: '6px 12px',
                borderRadius: '999px',
                fontSize: '11.5px',
                fontWeight: 600
              }}
            >
              🔒 Contraseñas y cédulas cifradas (SHA-256)
            </span>
            <span
              style={{
                backgroundColor: '#f0f5da',
                color: '#485b22',
                padding: '6px 12px',
                borderRadius: '999px',
                fontSize: '11.5px',
                fontWeight: 600
              }}
            >
              🛡️ Registro protegido con CAPTCHA
            </span>
          </div>
        </header>

        {/* Cuerpo dividido: Hero Figma a la izquierda + Tarjeta de Acceso a la derecha */}
        <main className="nexo-auth-grid">
          {/* Columna izquierda inspirada en el Hero del Figma */}
          <div
            className="nexo-auth-hero"
            style={{
              backgroundColor: '#201b55',
              borderRadius: '20px',
              padding: '32px',
              color: '#ffffff',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '22px',
              minWidth: 0
            }}
          >
            <div>
              <span
                style={{
                  display: 'inline-block',
                  backgroundColor: '#38316e',
                  color: '#d9d6ff',
                  fontSize: '10px',
                  fontWeight: 600,
                  padding: '5px 12px',
                  borderRadius: '12px',
                  letterSpacing: '0.5px',
                  marginBottom: '16px'
                }}
              >
                APRENDER HACIENDO · PROGRAMACIÓN III
              </span>
              <h1 style={{ fontSize: 'clamp(24px, 4.5vw, 32px)', fontWeight: 700, lineHeight: 1.2, color: '#ffffff', margin: '0 0 12px 0' }}>
                Menos teoría suelta.
                <br />
                Más ideas en acción.
              </h1>
              <p style={{ fontSize: '13.5px', color: '#cbc8e8', lineHeight: 1.55, margin: 0 }}>
                Ejemplos prácticos guiados por tu profesor, foro estudiantil colaborativo, sistema de rachas diarias y retos con puntos en tiempo real.
              </p>
            </div>

            {/* Ventana de código del diseño Figma */}
            <div className="nexo-editor-window">
              <div className="nexo-editor-topbar">
                <span className="nexo-svg-slot">
                  <img src={FIGMA_ICONS.winDot1} alt="" width={7} height={7} />
                </span>
                <span className="nexo-svg-slot">
                  <img src={FIGMA_ICONS.winDot2} alt="" width={7} height={7} />
                </span>
                <span className="nexo-svg-slot">
                  <img src={FIGMA_ICONS.winDot3} alt="" width={7} height={7} />
                </span>
                <span style={{ color: '#bdb8e0', fontSize: '11px', fontWeight: 500, marginLeft: '8px' }}>
                  comunidad.dart
                </span>
              </div>
              <div style={{ padding: '14px 16px', fontSize: '12.5px', lineHeight: 1.75 }}>
                <div>
                  <span style={{ color: '#777293', marginRight: '12px', fontSize: '11px' }}>01</span>
                  <span style={{ color: '#c6b9ff', fontWeight: 500 }}>{`const siguientePaso = {`}</span>
                </div>
                <div>
                  <span style={{ color: '#777293', marginRight: '12px', fontSize: '11px' }}>02</span>
                  <span style={{ color: '#dde0f9' }}>{`  aprender: "Flutter + SQL",`}</span>
                </div>
                <div>
                  <span style={{ color: '#777293', marginRight: '12px', fontSize: '11px' }}>03</span>
                  <span style={{ color: '#dde0f9' }}>{`  compartir: true,`}</span>
                </div>
                <div>
                  <span style={{ color: '#777293', marginRight: '12px', fontSize: '11px' }}>04</span>
                  <span style={{ color: '#caef76' }}>{`  comunidad: "Codethics"`}</span>
                </div>
                <div>
                  <span style={{ color: '#777293', marginRight: '12px', fontSize: '11px' }}>05</span>
                  <span style={{ color: '#a19bc4' }}>{`};  // construyamos juntos`}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Tarjeta derecha de Inicio de Sesión y Registro con CAPTCHA */}
          <div
            className="nexo-card nexo-auth-card codethics-anim-derecha"
            style={{
              padding: '28px',
              borderRadius: '20px',
              boxShadow: '0 16px 40px rgba(23, 29, 53, 0.06)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', gap: '10px' }}>
              <div>
                <h2 style={{ fontSize: '21px', fontWeight: 700, color: '#171d35', margin: 0 }}>
                  {vistaAcceso === 'login' ? 'Bienvenido de vuelta' : 'Crea tu cuenta estudiantil'}
                </h2>
                <p style={{ fontSize: '12.5px', color: '#6a7187', margin: '3px 0 0 0' }}>
                  {vistaAcceso === 'login'
                    ? 'Ingresa a tu espacio académico en Codethics.'
                    : 'Tus credenciales y cédula se cifran antes de guardarse.'}
                </p>
              </div>
              <img
                src="/logo-codethics.png"
                alt="Codethics"
                style={{ height: '38px', width: 'auto', objectFit: 'contain' }}
              />
            </div>

            {/* Selector de pestañas estilo Figma */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '6px',
                backgroundColor: '#f6f7fb',
                padding: '5px',
                borderRadius: '11px',
                marginBottom: '18px'
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setDesafioAdmin2FA(null);
                  setVistaAcceso('login');
                  setAlertaAcceso({ tipo: '', texto: '' });
                }}
                style={{
                  height: '36px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: vistaAcceso === 'login' ? '#ffffff' : 'transparent',
                  color: vistaAcceso === 'login' ? '#5146e5' : '#6a7187',
                  fontWeight: 600,
                  fontSize: '12.5px',
                  boxShadow: vistaAcceso === 'login' ? '0 2px 8px rgba(23, 29, 53, 0.06)' : 'none',
                  cursor: 'pointer'
                }}
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                onClick={() => {
                  setDesafioAdmin2FA(null);
                  setVistaAcceso('registro');
                  setAlertaAcceso({ tipo: '', texto: '' });
                  tiempoAperturaRegistroRef.current = Date.now();
                  setSemillaCaptcha((s) => s + 1);
                }}
                style={{
                  height: '36px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: vistaAcceso === 'registro' ? '#ffffff' : 'transparent',
                  color: vistaAcceso === 'registro' ? '#5146e5' : '#6a7187',
                  fontWeight: 600,
                  fontSize: '12.5px',
                  boxShadow: vistaAcceso === 'registro' ? '0 2px 8px rgba(23, 29, 53, 0.06)' : 'none',
                  cursor: 'pointer'
                }}
              >
                Crear cuenta
              </button>
            </div>

            {alertaAcceso.texto && (
              <div
                style={{
                  backgroundColor: alertaAcceso.tipo === 'error' ? '#fef2f2' : '#f0eeff',
                  color: alertaAcceso.tipo === 'error' ? '#991b1b' : '#201b55',
                  border: `1px solid ${alertaAcceso.tipo === 'error' ? '#fecaca' : '#c6b9ff'}`,
                  borderRadius: '10px',
                  padding: '10px 13px',
                  marginBottom: '14px',
                  fontSize: '12.5px',
                  fontWeight: 600
                }}
              >
                {alertaAcceso.texto}
              </div>
            )}

            {desafioAdmin2FA ? (
              <form onSubmit={confirmarDesafio2FAAdmin}>
                <div
                  style={{
                    backgroundColor: '#f6f5ff',
                    border: '1.5px solid #5146e5',
                    borderRadius: '14px',
                    padding: '16px',
                    marginBottom: '16px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                    <span
                      style={{
                        backgroundColor: '#201b55',
                        color: '#caef76',
                        fontSize: '10.5px',
                        fontWeight: 700,
                        padding: '3px 9px',
                        borderRadius: '999px'
                      }}
                    >
                      PASO 2 DE 2 · SEGURIDAD ADMINISTRADOR
                    </span>
                  </div>
                  <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#171d35', margin: '0 0 6px 0' }}>
                    Validación obligatoria en 2 pasos
                  </h3>
                  <p style={{ fontSize: '12.5px', color: '#4b5268', lineHeight: 1.5, margin: 0 }}>
                    Para proteger los datos cifrados de los estudiantes, enviamos un código de verificación al correo titular autorizado:{' '}
                    <strong style={{ color: '#5146e5' }}>{CORREO_VERIFICACION_ADMIN_2FA}</strong>
                    {desafioAdmin2FA.origen === 'registro'
                      ? ` (para autorizar el registro Admin de ${desafioAdmin2FA.correoMostrar}).`
                      : ` (para autorizar la sesión de ${desafioAdmin2FA.correoMostrar}).`}
                  </p>
                </div>

                <div className="field" style={{ marginBottom: '14px' }}>
                  <label className="label">
                    Código de 6 dígitos (o pega el enlace de confirmación recibido en {CORREO_VERIFICACION_ADMIN_2FA})
                  </label>
                  <input
                    className="input"
                    type="text"
                    value={codigoEntrada2FA}
                    onChange={(e) => setCodigoEntrada2FA(e.target.value)}
                    placeholder="Ej. 482910 (o pega el enlace del correo)"
                    autoFocus
                    required
                    style={{
                      fontFamily: '"JetBrains Mono", Consolas, monospace',
                      fontWeight: 700,
                      fontSize: '14px'
                    }}
                  />
                  <p className="help" style={{ color: '#6a7187', marginTop: '5px' }}>
                    Revisa la bandeja de entrada o la carpeta de Spam de <strong>{CORREO_VERIFICACION_ADMIN_2FA}</strong>.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={verificando2FA || !codigoEntrada2FA.trim()}
                  style={{
                    width: '100%',
                    height: '44px',
                    backgroundColor: verificando2FA || !codigoEntrada2FA.trim() ? '#a5a8be' : '#5146e5',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '10px',
                    fontWeight: 600,
                    fontSize: '13.5px',
                    cursor: verificando2FA || !codigoEntrada2FA.trim() ? 'not-allowed' : 'pointer',
                    marginBottom: '10px'
                  }}
                >
                  {verificando2FA
                    ? 'Verificando código en Supabase Auth...'
                    : desafioAdmin2FA.origen === 'registro'
                    ? 'Confirmar código y crear cuenta Admin →'
                    : 'Confirmar código y entrar como Admin →'}
                </button>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    disabled={segundosCooldown2FA > 0 || reenviando2FA}
                    onClick={reenviarCodigoDesafio2FAAdmin}
                    style={{
                      background: '#f0eeff',
                      color: segundosCooldown2FA > 0 ? '#6a7187' : '#5146e5',
                      border: 'none',
                      borderRadius: '8px',
                      padding: '7px 12px',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: segundosCooldown2FA > 0 ? 'not-allowed' : 'pointer'
                    }}
                  >
                    {reenviando2FA
                      ? 'Reenviando...'
                      : segundosCooldown2FA > 0
                      ? `Reenviar código (${segundosCooldown2FA}s)`
                      : '↻ Reenviar código al correo'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setDesafioAdmin2FA(null);
                      setCodigoEntrada2FA('');
                      setAlertaAcceso({ tipo: '', texto: '' });
                    }}
                    style={{
                      background: 'transparent',
                      color: '#6a7187',
                      border: '1px solid #e7e9f2',
                      borderRadius: '8px',
                      padding: '7px 12px',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    Cancelar y volver
                  </button>
                </div>
              </form>
            ) : vistaAcceso === 'login' ? (
              <form onSubmit={manejarLogin}>
                <div className="field">
                  <label className="label">Correo electrónico</label>
                  <div className="control">
                    <input
                      className="input"
                      type="email"
                      value={correo}
                      onChange={(e) => setCorreo(e.target.value)}
                      placeholder="estudiante@unimar.edu.ve"
                      required
                    />
                  </div>
                </div>

                <div className="field" style={{ marginBottom: '18px' }}>
                  <label className="label">Contraseña</label>
                  <div className="control">
                    <input
                      className="input"
                      type="password"
                      value={clave}
                      onChange={(e) => setClave(e.target.value)}
                      placeholder="••••••••"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={cargandoAuth}
                  style={{
                    width: '100%',
                    height: '44px',
                    backgroundColor: '#5146e5',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '10px',
                    fontWeight: 600,
                    fontSize: '13.5px',
                    cursor: 'pointer'
                  }}
                >
                  {cargandoAuth ? 'Verificando acceso...' : 'Entrar al portal →'}
                </button>
              </form>
            ) : (
              <form onSubmit={manejarRegistro}>
                <div className="field" style={{ marginBottom: '12px' }}>
                  <label className="label">Tipo de cuenta a registrar</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => setRolRegistroSeleccionado('usuario')}
                      style={{
                        padding: '8px 10px',
                        borderRadius: '9px',
                        border: rolRegistroSeleccionado === 'usuario' ? '2px solid #5146e5' : '1px solid #e7e9f2',
                        backgroundColor: rolRegistroSeleccionado === 'usuario' ? '#f0eeff' : '#f6f7fb',
                        color: rolRegistroSeleccionado === 'usuario' ? '#5146e5' : '#6a7187',
                        fontWeight: 600,
                        fontSize: '12px',
                        cursor: 'pointer'
                      }}
                    >
                      🎓 Estudiante
                    </button>
                    <button
                      type="button"
                      onClick={() => setRolRegistroSeleccionado('admin')}
                      style={{
                        padding: '8px 10px',
                        borderRadius: '9px',
                        border: rolRegistroSeleccionado === 'admin' ? '2px solid #201b55' : '1px solid #e7e9f2',
                        backgroundColor: rolRegistroSeleccionado === 'admin' ? '#201b55' : '#f6f7fb',
                        color: rolRegistroSeleccionado === 'admin' ? '#caef76' : '#6a7187',
                        fontWeight: 600,
                        fontSize: '12px',
                        cursor: 'pointer'
                      }}
                    >
                      🛡️ Administrador (2FA)
                    </button>
                  </div>
                  {rolRegistroSeleccionado === 'admin' && (
                    <p className="help" style={{ color: '#5146e5', fontWeight: 600, marginTop: '5px' }}>
                      🔒 Se enviará un código de verificación a <strong>{CORREO_VERIFICACION_ADMIN_2FA}</strong> antes de activar el rol Admin.
                    </p>
                  )}
                </div>

                <div className="field">
                  <label className="label">Nombre y apellido</label>
                  <input
                    className="input"
                    type="text"
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder="Ej. Fernando Beltrán"
                    required
                  />
                </div>

                <div className="field">
                  <label className="label">Cédula de identidad (se guarda cifrada en BD)</label>
                  <input
                    className={`input ${
                      cedulaYaRegistradaEnVivo ? 'is-danger' : digitosCedulaEnVivo.length >= 6 ? 'is-success' : ''
                    }`}
                    type="text"
                    value={cedula}
                    onChange={(e) => setCedula(e.target.value)}
                    placeholder="Ej. V-29.412.880"
                    required
                  />
                  {cedulaYaRegistradaEnVivo ? (
                    <p className="help is-danger" style={{ fontWeight: 600 }}>
                      Esta cédula ya pertenece a otra cuenta registrada.
                    </p>
                  ) : digitosCedulaEnVivo.length >= 6 ? (
                    <p className="help" style={{ color: '#465f23', fontWeight: 600 }}>
                      ✓ Cédula disponible · Se almacenará cifrada ({formatearCedulaEstandar(cedula)}).
                    </p>
                  ) : null}
                </div>

                <div className="field">
                  <label className="label">Correo electrónico único</label>
                  <input
                    className={`input ${
                      correoYaRegistradoEnVivo ? 'is-danger' : formatoCorreoValidoEnVivo ? 'is-success' : ''
                    }`}
                    type="email"
                    value={correo}
                    onChange={(e) => setCorreo(e.target.value)}
                    placeholder="estudiante@unimar.edu.ve"
                    required
                  />
                  {correoYaRegistradoEnVivo && (
                    <p className="help is-danger" style={{ fontWeight: 600 }}>
                      Este correo electrónico ya se encuentra registrado.
                    </p>
                  )}
                </div>

                <div className="nexo-form-row-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
                  <div>
                    <label className="label">Contraseña (SHA-256)</label>
                    <input
                      className="input"
                      type="password"
                      value={clave}
                      onChange={(e) => setClave(e.target.value)}
                      placeholder="Mín. 6 caracteres"
                      required
                    />
                  </div>
                  <div>
                    <label className="label">Confirmar</label>
                    <input
                      className={`input ${clavesNoCoincidenEnVivo ? 'is-danger' : ''}`}
                      type="password"
                      value={confirmarClave}
                      onChange={(e) => setConfirmarClave(e.target.value)}
                      placeholder="Repite la clave"
                      required
                    />
                  </div>
                </div>

                {clavesNoCoincidenEnVivo && (
                  <p className="help is-danger" style={{ fontWeight: 600, marginBottom: '10px' }}>
                    Las contraseñas ingresadas no coinciden.
                  </p>
                )}

                {/* CAPTCHA Anti-Bots Obligatorio */}
                <CaptchaVerificacionHumana
                  semillaReinicio={semillaCaptcha}
                  onEstadoCambio={(esValido) => setCaptchaValido(esValido)}
                />

                <button
                  type="submit"
                  disabled={bloqueoFormularioRegistro}
                  style={{
                    width: '100%',
                    height: '44px',
                    backgroundColor: bloqueoFormularioRegistro ? '#a5a8be' : '#5146e5',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '10px',
                    fontWeight: 600,
                    fontSize: '13px',
                    cursor: bloqueoFormularioRegistro ? 'not-allowed' : 'pointer'
                  }}
                >
                  {cargandoAuth
                    ? rolRegistroSeleccionado === 'admin'
                      ? 'Enviando código 2FA...'
                      : 'Cifrando y registrando...'
                    : !captchaValido
                    ? 'Resuelve el CAPTCHA para registrarte'
                    : rolRegistroSeleccionado === 'admin'
                    ? 'Enviar código 2FA y registrar Admin →'
                    : 'Completar registro de estudiante'}
                </button>
              </form>
            )}
          </div>
        </main>

        {/* Pie de página estilo Figma con Easter Egg en 2026 */}
        <footer
          style={{
            maxWidth: '1144px',
            width: '100%',
            margin: '0 auto',
            padding: '16px 20px 24px',
            borderTop: '1px solid #e1e4ef',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
            fontSize: '11.5px',
            color: '#6a7187'
          }}
        >
          <div>
            <strong style={{ color: '#171d35', fontSize: '14px', marginRight: '10px' }}>Codethics</strong>
            Conocimiento que conecta · Universidad de Margarita (UNIMAR)
          </div>
          <div>
            © Codethics{' '}
            <span onClick={manejarClicEasterEgg2026} style={{ cursor: 'pointer', fontWeight: 600, userSelect: 'none' }}>
              2026
            </span>
          </div>
        </footer>
      </div>
    );
  }

  const ejemploActual = ejemplosActivos[indiceEjemplo] || ejemplosActivos[0] || EJEMPLOS_BASE_DOCENTE[0];
  const migaActual = TRANSICIONES_APARTADOS_JSON[seccionActiva]?.miga || 'Inicio';
  const cedulaLegiblePropia = descifrarCedulaUsuario(usuarioActivo.cedula);

  // ==========================================================================
  // VISTA 2: PORTAL ESTUDIANTIL AUTENTICADO ADAPTADO FIELMENTE AL FIGMA
  // ==========================================================================
  return (
    <div className="nexo-shell">
      <style>{`
        .driver-popover.compaprende-driver-popover {
          background: #201b55;
          color: #FFFFFF;
          border: 1px solid #4b4478;
          border-radius: 14px;
          padding: 18px 20px;
          max-width: min(390px, calc(100vw - 24px));
          box-shadow: 0 20px 44px rgba(23, 29, 53, 0.45);
        }
        .driver-popover.compaprende-driver-popover .driver-popover-title {
          color: #FFFFFF;
          font-size: 1rem;
          font-weight: 700;
          margin-bottom: 6px;
        }
        .driver-popover.compaprende-driver-popover .driver-popover-description {
          color: #cbc8e8;
          font-size: 0.85rem;
          line-height: 1.5;
          margin-bottom: 12px;
        }
        .driver-popover.compaprende-driver-popover .driver-popover-progress-text {
          color: #caef76;
          font-size: 0.75rem;
          font-weight: 600;
        }
        .driver-popover.compaprende-driver-popover .driver-popover-prev-btn {
          background-color: #2c2753 !important;
          color: #d9d6ff !important;
          border: 1px solid #4b4478 !important;
          border-radius: 7px !important;
          padding: 6px 12px !important;
          font-size: 0.75rem !important;
          font-weight: 600 !important;
          text-shadow: none !important;
        }
        .driver-popover.compaprende-driver-popover .driver-popover-next-btn {
          background-color: #caef76 !important;
          color: #233511 !important;
          border: none !important;
          border-radius: 7px !important;
          padding: 6px 14px !important;
          font-size: 0.75rem !important;
          font-weight: 700 !important;
          text-shadow: none !important;
        }
        .driver-popover.compaprende-driver-popover .driver-popover-close-btn {
          color: #cbc8e8 !important;
          background: transparent !important;
          border: none !important;
        }
      `}</style>

      {/* Fondo semitransparente móvil cuando el menú lateral se despliega */}
      <div
        className={`nexo-sidebar-backdrop ${menuLateralMovilAbierto ? 'is-open' : ''}`}
        onClick={() => setMenuLateralMovilAbierto(false)}
      />

      {/* ====================================================================
          NAVEGACIÓN LATERAL IZQUIERDA (224px · EXACTA AL DISEÑO FIGMA 2006:292)
          Sin el apartado de Noticias
          ==================================================================== */}
      <aside className={`nexo-sidebar ${menuLateralMovilAbierto ? 'is-open' : ''}`}>
        <div>
          {/* Marca e Ingeniería de Sistemas */}
          <div style={{ padding: '0 12px', marginBottom: '34px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <span
                style={{
                  fontSize: '29px',
                  fontWeight: 800,
                  color: 'var(--nx-ink)',
                  letterSpacing: '-0.8px',
                  lineHeight: 1.15
                }}
              >
                Codethics
              </span>
              <button
                type="button"
                className="nexo-mobile-close"
                onClick={() => setMenuLateralMovilAbierto(false)}
                aria-label="Cerrar navegación"
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  border: '1px solid var(--nx-border)',
                  backgroundColor: 'var(--nx-surface-subtle)',
                  color: 'var(--nx-ink)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '14px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                ✕
              </button>
            </div>
            <p
              style={{
                fontSize: '9px',
                fontWeight: 600,
                color: 'var(--nx-muted)',
                letterSpacing: '0.55px',
                margin: '4px 0 0 1px'
              }}
            >
              INGENIERÍA DE SISTEMAS
            </p>
          </div>

          {/* Bloque TU COMUNIDAD */}
          <p
            style={{
              fontSize: '10px',
              fontWeight: 600,
              color: 'var(--nx-muted)',
              letterSpacing: '0.5px',
              padding: '0 12px',
              margin: '0 0 10px 0'
            }}
          >
            TU COMUNIDAD
          </p>

          <nav style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <button
              type="button"
              onClick={() => cambiarSeccionConTransicion('principal')}
              className={`nexo-nav-item ${seccionActiva === 'principal' ? 'is-active' : ''}`}
            >
              <span className="nexo-svg-slot">
                <img
                  src={FIGMA_ICONS.home}
                  alt=""
                  width={20}
                  height={20}
                  className={seccionActiva === 'principal' ? '' : 'nexo-icon-home-inactive'}
                />
              </span>
              <span>Inicio</span>
            </button>

            <button
              type="button"
              onClick={() => cambiarSeccionConTransicion('foro')}
              className={`nexo-nav-item ${seccionActiva === 'foro' ? 'is-active' : ''}`}
            >
              <span className="nexo-svg-slot">
                <img
                  src={FIGMA_ICONS.forum}
                  alt=""
                  width={20}
                  height={20}
                  className={seccionActiva === 'foro' ? 'nexo-icon-tint-indigo' : ''}
                />
              </span>
              <span>Foro estudiantil</span>
            </button>

            <button
              type="button"
              onClick={() => cambiarSeccionConTransicion('ejemplos')}
              className={`nexo-nav-item ${seccionActiva === 'ejemplos' ? 'is-active' : ''}`}
            >
              <span className="nexo-svg-slot">
                <img
                  src={FIGMA_ICONS.code}
                  alt=""
                  width={20}
                  height={20}
                  className={seccionActiva === 'ejemplos' ? 'nexo-icon-tint-indigo' : ''}
                />
              </span>
              <span>Ejemplos</span>
            </button>

            <button
              type="button"
              onClick={() => cambiarSeccionConTransicion('quests')}
              className={`nexo-nav-item ${seccionActiva === 'quests' ? 'is-active' : ''}`}
              style={{ justifyContent: 'space-between' }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '12px' }}>
                <span className="nexo-svg-slot">
                  <img
                    src={FIGMA_ICONS.quest}
                    alt=""
                    width={20}
                    height={20}
                    className={seccionActiva === 'quests' ? 'nexo-icon-tint-indigo' : ''}
                  />
                </span>
                <span>Quests</span>
              </span>
              <span
                style={{
                  backgroundColor: '#eaf6bc',
                  color: '#3b521d',
                  fontSize: '12px',
                  fontWeight: 600,
                  borderRadius: '6px',
                  minWidth: '24px',
                  height: '22px',
                  padding: '0 6px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                {questsPendientesCount > 0 ? questsPendientesCount : questsActivas.length}
              </span>
            </button>

            {esAdmin && (
              <button
                type="button"
                onClick={() => cambiarSeccionConTransicion('admin_bd')}
                className={`nexo-nav-item ${seccionActiva === 'admin_bd' ? 'is-active' : ''}`}
              >
                <span className="nexo-svg-slot">
                  <img
                    src={FIGMA_ICONS.code}
                    alt=""
                    width={20}
                    height={20}
                    className={seccionActiva === 'admin_bd' ? 'nexo-icon-tint-indigo' : ''}
                  />
                </span>
                <span>Base de datos</span>
              </button>
            )}
          </nav>

          {/* Separador de utilidades del diseño Figma */}
          <div style={{ height: '1px', backgroundColor: 'var(--nx-border)', margin: '22px 12px 16px' }} />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <button
              type="button"
              onClick={() => {
                cambiarSeccionConTransicion('principal');
                setTimeout(() => {
                  document.getElementById('tour-leaderboard')?.scrollIntoView({ behavior: 'smooth' });
                }, 120);
              }}
              className="nexo-nav-item"
            >
              <span className="nexo-svg-slot">
                <img src={FIGMA_ICONS.book} alt="" width={20} height={20} />
              </span>
              <span>Ranking estudiantil</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMenuLateralMovilAbierto(false);
                iniciarTourDriverJS();
              }}
              className="nexo-nav-item"
            >
              <span className="nexo-svg-slot">
                <img src={FIGMA_ICONS.help} alt="" width={20} height={20} />
              </span>
              <span>Guía del portal</span>
            </button>
          </div>

          {/* Tarjeta "Mejor, en equipo." exacta al Figma (2006:338) */}
          <div
            style={{
              backgroundColor: 'var(--nx-invite-bg)',
              borderRadius: '14px',
              padding: '18px 16px',
              marginTop: '28px'
            }}
          >
            <p style={{ fontSize: '15px', fontWeight: 600, color: 'var(--nx-ink)', margin: '0 0 6px 0', lineHeight: '22px' }}>
              Mejor, en equipo.
            </p>
            <p style={{ fontSize: '12px', color: 'var(--nx-muted)', margin: '0 0 14px 0', lineHeight: '17px' }}>
              Una buena pregunta puede ser el inicio de una gran idea.
            </p>
            <button
              type="button"
              onClick={() => cambiarSeccionConTransicion('foro')}
              style={{
                width: '100%',
                height: '40px',
                backgroundColor: 'var(--nx-surface)',
                color: 'var(--nx-accent)',
                border: '1px solid var(--nx-border)',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Ir a la comunidad
            </button>
          </div>
        </div>

        {/* Cierre inferior de la navegación lateral */}
        <div style={{ padding: '24px 12px 0' }}>
          <p style={{ fontSize: '9px', fontWeight: 600, color: 'var(--nx-muted)', letterSpacing: '0.5px', margin: '0 0 4px 0' }}>
            HECHO PARA COMPARTIR
          </p>
          <p style={{ fontSize: '11px', color: 'var(--nx-muted)', lineHeight: '16px', margin: 0 }}>
            Aprendizaje abierto.
            <br />
            Conexiones reales.
          </p>
        </div>
      </aside>

      {/* ====================================================================
          ÁREA PRINCIPAL DERECHA (BARRA SUPERIOR 2006:293 + LIENZO + FOOTER)
          ==================================================================== */}
      <div className="nexo-main-area">
        <div>
          {/* Barra superior sticky exacta al nodo 2006:293 de Figma */}
          <header className="nexo-topbar">
            {/* Miga de pan izquierda + botón menú móvil */}
            <div className="nexo-topbar-left" style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
              <button
                type="button"
                className="nexo-mobile-toggle"
                onClick={() => setMenuLateralMovilAbierto(!menuLateralMovilAbierto)}
                aria-label="Abrir navegación"
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '9px',
                  border: '1px solid var(--nx-border)',
                  backgroundColor: 'var(--nx-surface)',
                  color: 'var(--nx-ink)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  flexShrink: 0,
                  cursor: 'pointer'
                }}
              >
                ☰
              </button>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', minWidth: 0 }}>
                <span className="nexo-crumb-prefix" style={{ color: 'var(--nx-muted)', fontWeight: 400, whiteSpace: 'nowrap' }}>Comunidad /</span>
                <span style={{ color: 'var(--nx-ink)', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{migaActual}</span>
              </div>
            </div>

            {/* Buscador central "Busca temas, ejemplos o preguntas…" con atajo ⌘K */}
            <div
              ref={contBusquedaGlobalRef}
              className="nexo-search-box"
              style={{ position: 'relative', flex: 1, maxWidth: '470px' }}
            >
              <div
                style={{
                  backgroundColor: 'var(--nx-bg)',
                  border: focoBusquedaGlobal ? '1px solid var(--nx-accent)' : '1px solid transparent',
                  borderRadius: '10px',
                  height: '44px',
                  padding: '0 10px 0 14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px'
                }}
              >
                <span className="nexo-svg-slot">
                  <img src={FIGMA_ICONS.search} alt="" width={20} height={20} />
                </span>
                <input
                  ref={inputBusquedaGlobalRef}
                  type="text"
                  value={busquedaGlobalTop}
                  onFocus={() => setFocoBusquedaGlobal(true)}
                  onChange={(e) => {
                    setBusquedaGlobalTop(e.target.value);
                    setFocoBusquedaGlobal(true);
                  }}
                  placeholder="Busca temas, ejemplos o preguntas…"
                  style={{
                    flex: 1,
                    minWidth: 0,
                    border: 'none',
                    outline: 'none',
                    backgroundColor: 'transparent',
                    color: 'var(--nx-ink)',
                    fontSize: '13px',
                    fontFamily: 'inherit'
                  }}
                />
                <span
                  className="nexo-kbd-hint"
                  style={{
                    backgroundColor: 'var(--nx-surface)',
                    border: '1px solid var(--nx-border)',
                    borderRadius: '5px',
                    padding: '2px 7px',
                    fontSize: '11px',
                    fontWeight: 500,
                    color: 'var(--nx-muted)',
                    flexShrink: 0
                  }}
                >
                  ⌘ K
                </span>
              </div>

              {focoBusquedaGlobal && terminoBusqueda.length >= 2 && (
                <div
                  className="nexo-card"
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 8px)',
                    left: 0,
                    right: 0,
                    padding: '8px',
                    boxShadow: '0 16px 36px rgba(23, 29, 53, 0.14)',
                    zIndex: 90
                  }}
                >
                  {resultadosBusquedaRapida.length === 0 ? (
                    <p style={{ margin: 0, padding: '10px', fontSize: '12.5px', color: 'var(--nx-muted)' }}>
                      No se encontraron resultados para «{busquedaGlobalTop}».
                    </p>
                  ) : (
                    resultadosBusquedaRapida.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => {
                          r.accion();
                          setBusquedaGlobalTop('');
                          setFocoBusquedaGlobal(false);
                        }}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          padding: '9px 10px',
                          border: 'none',
                          borderRadius: '8px',
                          backgroundColor: 'transparent',
                          color: 'var(--nx-ink)',
                          cursor: 'pointer',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '10px'
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: '13px', fontWeight: 600 }}>{r.titulo}</div>
                          <div style={{ fontSize: '11px', color: 'var(--nx-muted)' }}>{r.sub}</div>
                        </div>
                        <span
                          style={{
                            backgroundColor: '#f0eeff',
                            color: '#5146e5',
                            fontSize: '10px',
                            fontWeight: 600,
                            padding: '3px 8px',
                            borderRadius: '6px',
                            flexShrink: 0
                          }}
                        >
                          {r.tipo}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Indicadores derechos: Puntos + Racha + Campana Avisos + Mi Espacio + Rueda de Ajustes */}
            <div id="tour-header-perfil" className="nexo-topbar-right" style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              {/* Píldora de puntos exacta al Figma (#f0f5da / #485b22) */}
              <button
                type="button"
                className="nexo-pill-pts"
                onClick={() => cambiarSeccionConTransicion('quests')}
                title="Ver mis quests y puntos"
                style={{
                  backgroundColor: '#f0f5da',
                  color: '#485b22',
                  border: 'none',
                  borderRadius: '18px',
                  height: '36px',
                  padding: '0 14px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <span className="nexo-svg-slot">
                  <img src={FIGMA_ICONS.questPill} alt="" width={18} height={18} />
                </span>
                <span>{puntosQuests} pts</span>
              </button>

              {/* Píldora de Racha Diaria sincronizada con BD */}
              <div
                className="nexo-pill-streak"
                title={`Racha activa: ${rachaDiasActual} día(s) seguidos · Récord personal: ${mejorRachaActual}d`}
                style={{
                  backgroundColor: '#fff4e5',
                  color: '#9a4d0c',
                  border: '1px solid #fde3c0',
                  borderRadius: '18px',
                  height: '36px',
                  padding: '0 12px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '12.5px',
                  fontWeight: 600
                }}
              >
                <span>🔥 {rachaDiasActual}d</span>
              </div>

              {/* Campana de Avisos del Docente */}
              <button
                type="button"
                title={avisosInicio.length > 0 ? `${avisosInicio.length} aviso(s) del docente` : 'Avisos de la cátedra'}
                onClick={() => {
                  cambiarSeccionConTransicion('principal');
                  if (esDocenteOAdmin && avisosInicio.length === 0) setMostrarFormAviso(true);
                  setTimeout(() => {
                    document.getElementById('cartelera-avisos-docente')?.scrollIntoView({ behavior: 'smooth' });
                  }, 100);
                }}
                style={{
                  position: 'relative',
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: 'transparent',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
              >
                <span className="nexo-svg-slot">
                  <img src={FIGMA_ICONS.bell} alt="" width={20} height={20} />
                </span>
                {avisosInicio.length > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: '7px',
                      right: '7px',
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      backgroundColor: '#5146e5'
                    }}
                  />
                )}
              </button>

              {/* Botón Mi espacio + Rueda de Ajustes desplegable */}
              <div id="tour-btn-engranaje" style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <div
                  className="nexo-user-pill"
                  onClick={() => setMenuEngranajeAbierto(!menuEngranajeAbierto)}
                  title={`${usuarioActivo.nombre} · ${cedulaLegiblePropia}`}
                  style={{
                    backgroundColor: 'var(--nx-surface)',
                    border: '1px solid var(--nx-border)',
                    borderRadius: '10px',
                    height: '44px',
                    padding: '0 14px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '9px',
                    cursor: 'pointer'
                  }}
                >
                  <span className="nexo-svg-slot">
                    <img src={FIGMA_ICONS.user} alt="" width={20} height={20} />
                  </span>
                  <div className="nexo-user-pill-text" style={{ lineHeight: 1.15 }}>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--nx-ink)' }}>
                      {usuarioActivo.nombre.split(' ')[0] || 'Mi espacio'}
                    </div>
                    <div style={{ fontSize: '10px', fontWeight: 600, color: '#5146e5' }}>
                      {rolUsuarioActual === 'admin' ? 'ADMIN' : rolUsuarioActual === 'docente' ? 'DOCENTE' : 'MI ESPACIO'}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setMenuEngranajeAbierto(!menuEngranajeAbierto)}
                  title="Ajustes y sesión"
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '10px',
                    border: '1px solid #38316e',
                    backgroundColor: menuEngranajeAbierto ? '#5146e5' : '#201b55',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer'
                  }}
                >
                  <IconoEngranajeSVG size={18} color="#FFFFFF" />
                </button>

                {menuEngranajeAbierto && (
                  <div
                    className="nexo-gear-dropdown"
                    style={{
                      position: 'absolute',
                      top: 'calc(100% + 8px)',
                      right: 0,
                      width: '270px',
                      maxWidth: 'calc(100vw - 24px)',
                      backgroundColor: '#201b55',
                      border: '1px solid #4b4478',
                      borderRadius: '14px',
                      padding: '14px',
                      boxShadow: '0 16px 36px rgba(23, 29, 53, 0.42)',
                      zIndex: 99
                    }}
                  >
                    <div style={{ borderBottom: '1px solid #38316e', paddingBottom: '10px', marginBottom: '10px' }}>
                      <p style={{ color: '#ffffff', fontSize: '13px', fontWeight: 700, margin: 0 }}>
                        {usuarioActivo.nombre}
                      </p>
                      <p style={{ color: '#cbc8e8', fontSize: '11px', margin: '2px 0 0 0' }}>
                        🔒 Cédula cifrada: {cedulaLegiblePropia}
                      </p>
                      <p style={{ color: '#caef76', fontSize: '11px', fontWeight: 600, margin: '3px 0 0 0' }}>
                        🔥 Racha actual: {rachaDiasActual}d (Récord: {mejorRachaActual}d)
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setModoNoche(!modoNoche)}
                      style={{
                        width: '100%',
                        padding: '9px 10px',
                        marginBottom: '6px',
                        backgroundColor: modoNoche ? '#5146e5' : '#ffffff',
                        color: modoNoche ? '#ffffff' : '#171d35',
                        fontWeight: 600,
                        fontSize: '12px',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer'
                      }}
                    >
                      Modo oscuro: {modoNoche ? 'Activado' : 'Desactivado'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMenuEngranajeAbierto(false);
                        iniciarTourDriverJS();
                      }}
                      style={{
                        width: '100%',
                        padding: '9px 10px',
                        marginBottom: '6px',
                        backgroundColor: '#38316e',
                        color: '#d9d6ff',
                        fontWeight: 600,
                        fontSize: '12px',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer'
                      }}
                    >
                      Iniciar guía del portal
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (driverTourRef.current) {
                          try {
                            driverTourRef.current.destroy();
                          } catch {}
                        }
                        setMenuEngranajeAbierto(false);
                        setSeccionActiva('principal');
                        setRespuestasQuests({});
                        setSeleccionBorradorQuests({});
                        setSeleccionBorradorGuia(null);
                        setGuiasConfirmadasPorEjemplo({});
                        setEjemplosResueltosIds({});
                        setPuntosHistoricosQuests(0);
                        setBloquesSeleccionados([]);
                        setMensajeValidacionBloques(null);
                        setUsuarioActivo(null);
                      }}
                      style={{
                        width: '100%',
                        padding: '9px 10px',
                        backgroundColor: '#caef76',
                        color: '#233511',
                        fontWeight: 700,
                        fontSize: '12px',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: 'pointer'
                      }}
                    >
                      Cerrar sesión
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          {infoTransicionActiva && <div className="codethics-barra-transicion" />}

          {/* CONTENIDO PRINCIPAL DEL APARTADO ACTIVO */}
          <main className="nexo-content-wrap">
            <div
              key={`${seccionActiva}-${claveAnimacionSeccion}`}
              className={`codethics-cascada ${
                direccionAnimacionJSON === 'derecha' ? 'codethics-anim-derecha' : 'codethics-anim-izquierda'
              }`}
            >
              {/* ==============================================================
                  APARTADO 1: INICIO (FIEL AL DISEÑO FIGMA 2006:291, SIN NOTICIAS)
                  ============================================================== */}
              {seccionActiva === 'principal' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
                  {/* Bienvenida (2006:294) */}
                  <div id="tour-bienvenida">
                    <h1
                      style={{
                        fontSize: 'clamp(24px, 3vw, 32px)',
                        fontWeight: 700,
                        color: 'var(--nx-ink)',
                        lineHeight: 1.25,
                        margin: '0 0 6px 0'
                      }}
                    >
                      Tu próxima gran idea empieza aquí.
                    </h1>
                    <p style={{ fontSize: '14px', color: 'var(--nx-muted)', margin: 0 }}>
                      Aprende a tu ritmo, comparte lo que sabes y construye con tu comunidad,{' '}
                      <strong style={{ color: 'var(--nx-ink)' }}>{usuarioActivo.nombre}</strong>.
                    </p>
                  </div>

                  {/* Cartelera de Avisos Oficiales del Docente (visible si hay avisos o si es Docente/Admin) */}
                  {(esDocenteOAdmin || avisosInicio.length > 0) && (
                    <section
                      id="cartelera-avisos-docente"
                      className="nexo-card"
                      style={{ padding: '20px 24px', borderLeft: '4px solid #5146e5' }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '10px',
                          marginBottom: avisosInicio.length > 0 || mostrarFormAviso ? '14px' : 0
                        }}
                      >
                        <div>
                          <span
                            style={{
                              backgroundColor: '#f0eeff',
                              color: '#5146e5',
                              fontSize: '10px',
                              fontWeight: 600,
                              padding: '4px 10px',
                              borderRadius: '999px'
                            }}
                          >
                            CARTELERA DOCENTE · PROGRAMACIÓN III
                          </span>
                          <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--nx-ink)', margin: '6px 0 0 0' }}>
                            Avisos oficiales de la cátedra
                          </h3>
                        </div>

                        {esDocenteOAdmin && (
                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              onClick={() => {
                                if (mostrarFormAviso) cancelarFormularioAvisoDocente();
                                else {
                                  setIdAvisoEditando(null);
                                  setTituloNuevoAviso('');
                                  setContenidoNuevoAviso('');
                                  setImportanciaNuevoAviso('informativo');
                                  setMostrarFormAviso(true);
                                }
                              }}
                              style={{
                                backgroundColor: '#5146e5',
                                color: '#ffffff',
                                border: 'none',
                                borderRadius: '8px',
                                padding: '8px 14px',
                                fontSize: '12px',
                                fontWeight: 600,
                                cursor: 'pointer'
                              }}
                            >
                              {mostrarFormAviso ? 'Ocultar formulario' : '+ Publicar aviso'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                cambiarSeccionConTransicion('ejemplos');
                                abrirNuevoFormularioEjemploDocente();
                              }}
                              style={{
                                backgroundColor: '#f0eeff',
                                color: '#5146e5',
                                border: 'none',
                                borderRadius: '8px',
                                padding: '8px 13px',
                                fontSize: '12px',
                                fontWeight: 600,
                                cursor: 'pointer'
                              }}
                            >
                              + Agregar ejemplo
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                cambiarSeccionConTransicion('quests');
                                abrirNuevoFormularioQuestDocente();
                              }}
                              style={{
                                backgroundColor: '#eaf5c8',
                                color: '#233511',
                                border: 'none',
                                borderRadius: '8px',
                                padding: '8px 13px',
                                fontSize: '12px',
                                fontWeight: 600,
                                cursor: 'pointer'
                              }}
                            >
                              + Agregar quest
                            </button>
                          </div>
                        )}
                      </div>

                      {esDocenteOAdmin && mostrarFormAviso && (
                        <form
                          onSubmit={publicarAvisoDocente}
                          style={{
                            backgroundColor: 'var(--nx-surface-subtle)',
                            border: '1px solid var(--nx-border)',
                            borderRadius: '12px',
                            padding: '16px',
                            marginBottom: avisosInicio.length > 0 ? '14px' : 0
                          }}
                        >
                          <div className="nexo-avisos-form-grid" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '10px', marginBottom: '10px' }}>
                            <input
                              className="input is-small"
                              type="text"
                              value={tituloNuevoAviso}
                              onChange={(e) => setTituloNuevoAviso(e.target.value)}
                              placeholder="Título del aviso para los estudiantes..."
                              required
                            />
                            <select
                              className="input is-small"
                              value={importanciaNuevoAviso}
                              onChange={(e) => setImportanciaNuevoAviso(e.target.value)}
                            >
                              <option value="informativo">Informativo</option>
                              <option value="importante">Importante</option>
                              <option value="evaluacion">Evaluación</option>
                            </select>
                          </div>
                          <textarea
                            className="textarea is-small"
                            rows={2}
                            value={contenidoNuevoAviso}
                            onChange={(e) => setContenidoNuevoAviso(e.target.value)}
                            placeholder="Escribe el comunicado visible en Inicio..."
                            style={{ marginBottom: '10px' }}
                            required
                          />
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              type="submit"
                              disabled={guardandoAviso}
                              style={{
                                backgroundColor: '#5146e5',
                                color: '#ffffff',
                                border: 'none',
                                borderRadius: '8px',
                                padding: '7px 14px',
                                fontSize: '12px',
                                fontWeight: 600,
                                cursor: 'pointer'
                              }}
                            >
                              {idAvisoEditando !== null ? 'Guardar cambios' : 'Publicar aviso'}
                            </button>
                            <button
                              type="button"
                              onClick={cancelarFormularioAvisoDocente}
                              style={{
                                backgroundColor: 'transparent',
                                color: 'var(--nx-muted)',
                                border: '1px solid var(--nx-border)',
                                borderRadius: '8px',
                                padding: '7px 12px',
                                fontSize: '12px',
                                fontWeight: 600,
                                cursor: 'pointer'
                              }}
                            >
                              Cancelar
                            </button>
                          </div>
                        </form>
                      )}

                      {avisosInicio.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                          {avisosInicio.map((av) => {
                            const imp = String(av.importancia || 'informativo').toLowerCase();
                            return (
                              <div
                                key={av.id}
                                style={{
                                  backgroundColor: 'var(--nx-surface-subtle)',
                                  border: '1px solid var(--nx-border)',
                                  borderRadius: '10px',
                                  padding: '12px 16px',
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'flex-start',
                                  gap: '12px',
                                  flexWrap: 'wrap'
                                }}
                              >
                                <div style={{ flex: 1, minWidth: '220px' }}>
                                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '4px' }}>
                                    <span
                                      style={{
                                        backgroundColor: imp === 'evaluacion' ? '#fee2e2' : imp === 'importante' ? '#fef3c7' : '#f0eeff',
                                        color: imp === 'evaluacion' ? '#991b1b' : imp === 'importante' ? '#92400e' : '#5146e5',
                                        fontSize: '10px',
                                        fontWeight: 700,
                                        padding: '2px 8px',
                                        borderRadius: '6px'
                                      }}
                                    >
                                      {imp.toUpperCase()}
                                    </span>
                                    <span style={{ fontSize: '11px', color: 'var(--nx-muted)' }}>
                                      Por Prof. {av.autor_nombre || 'Flavio'}
                                    </span>
                                  </div>
                                  <h4 style={{ margin: '0 0 3px 0', fontSize: '14.5px', fontWeight: 600, color: 'var(--nx-ink)' }}>
                                    {av.titulo}
                                  </h4>
                                  <p style={{ margin: 0, fontSize: '13px', color: 'var(--nx-muted)', whiteSpace: 'pre-line' }}>
                                    {av.contenido}
                                  </p>
                                </div>

                                {esDocenteOAdmin && (
                                  <div style={{ display: 'flex', gap: '6px' }}>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setIdAvisoEditando(av.id);
                                        setTituloNuevoAviso(av.titulo || '');
                                        setContenidoNuevoAviso(av.contenido || '');
                                        setImportanciaNuevoAviso(av.importancia || 'informativo');
                                        setMostrarFormAviso(true);
                                      }}
                                      style={{
                                        backgroundColor: '#f0eeff',
                                        color: '#5146e5',
                                        border: 'none',
                                        borderRadius: '7px',
                                        padding: '5px 10px',
                                        fontSize: '11.5px',
                                        fontWeight: 600,
                                        cursor: 'pointer'
                                      }}
                                    >
                                      Editar
                                    </button>
                                    {idAvisoConfirmarQuitar === av.id ? (
                                      <button
                                        type="button"
                                        onClick={() => eliminarAvisoDocente(av.id)}
                                        style={{
                                          backgroundColor: '#dc2626',
                                          color: '#ffffff',
                                          border: 'none',
                                          borderRadius: '7px',
                                          padding: '5px 10px',
                                          fontSize: '11.5px',
                                          fontWeight: 600,
                                          cursor: 'pointer'
                                        }}
                                      >
                                        Confirmar quitar
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => setIdAvisoConfirmarQuitar(av.id)}
                                        style={{
                                          backgroundColor: '#fee2e2',
                                          color: '#991b1b',
                                          border: 'none',
                                          borderRadius: '7px',
                                          padding: '5px 10px',
                                          fontSize: '11.5px',
                                          fontWeight: 600,
                                          cursor: 'pointer'
                                        }}
                                      >
                                        Quitar
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </section>
                  )}

                  {/* Destacado de la comunidad (Exacto al nodo 2006:295 de Figma) */}
                  <section id="tour-accesos-rapidos" className="nexo-hero-community">
                    <div>
                      <span
                        style={{
                          display: 'inline-block',
                          backgroundColor: '#38316e',
                          color: '#d9d6ff',
                          fontSize: '10px',
                          fontWeight: 600,
                          padding: '5px 12px',
                          borderRadius: '12px',
                          letterSpacing: '0.4px',
                          marginBottom: '14px'
                        }}
                      >
                        APRENDER HACIENDO
                      </span>
                      <h2
                        style={{
                          fontSize: 'clamp(26px, 3vw, 34px)',
                          fontWeight: 700,
                          lineHeight: 1.2,
                          color: '#ffffff',
                          margin: '0 0 10px 0'
                        }}
                      >
                        Menos teoría suelta.
                        <br />
                        Más ideas en acción.
                      </h2>
                      <p style={{ fontSize: '13px', color: '#cbc8e8', margin: '0 0 22px 0' }}>
                        Ejemplos reales, dudas compartidas y retos diseñados por tu docente que te hacen crecer.
                      </p>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => cambiarSeccionConTransicion('ejemplos')}
                          style={{
                            backgroundColor: '#caef76',
                            color: '#233511',
                            border: 'none',
                            borderRadius: '9px',
                            height: '40px',
                            padding: '0 16px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '10px',
                            fontSize: '13px',
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                        >
                          <span>Explorar ejemplos</span>
                          <span className="nexo-svg-slot">
                            <img src={FIGMA_ICONS.arrowAccess} alt="" width={18} height={18} />
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => cambiarSeccionConTransicion('quests')}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#eeeafe',
                            fontSize: '13px',
                            fontWeight: 500,
                            cursor: 'pointer',
                            padding: 0
                          }}
                        >
                          Conocer las quests →
                        </button>
                      </div>
                    </div>

                    {/* Ventana del editor exacta a 2006:377 */}
                    <div className="nexo-editor-window">
                      <div className="nexo-editor-topbar">
                        <span className="nexo-svg-slot">
                          <img src={FIGMA_ICONS.winDot1} alt="" width={7} height={7} />
                        </span>
                        <span className="nexo-svg-slot">
                          <img src={FIGMA_ICONS.winDot2} alt="" width={7} height={7} />
                        </span>
                        <span className="nexo-svg-slot">
                          <img src={FIGMA_ICONS.winDot3} alt="" width={7} height={7} />
                        </span>
                        <span style={{ color: '#bdb8e0', fontSize: '11px', fontWeight: 500, marginLeft: '8px' }}>
                          comunidad.dart
                        </span>
                      </div>
                      <div style={{ padding: '14px 16px', fontSize: '13px', lineHeight: 1.75 }}>
                        <div>
                          <span style={{ color: '#777293', marginRight: '14px', fontSize: '11px' }}>01</span>
                          <span style={{ color: '#c6b9ff', fontWeight: 500 }}>{`const siguientePaso = {`}</span>
                        </div>
                        <div>
                          <span style={{ color: '#777293', marginRight: '14px', fontSize: '11px' }}>02</span>
                          <span style={{ color: '#dde0f9' }}>{`  aprender: "algo nuevo",`}</span>
                        </div>
                        <div>
                          <span style={{ color: '#777293', marginRight: '14px', fontSize: '11px' }}>03</span>
                          <span style={{ color: '#dde0f9' }}>{`  compartir: true,`}</span>
                        </div>
                        <div>
                          <span style={{ color: '#777293', marginRight: '14px', fontSize: '11px' }}>04</span>
                          <span style={{ color: '#caef76' }}>{`  comunidad: "Codethics"`}</span>
                        </div>
                        <div>
                          <span style={{ color: '#777293', marginRight: '14px', fontSize: '11px' }}>05</span>
                          <span style={{ color: '#a19bc4' }}>{`};  // construyamos juntos`}</span>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Rejilla Bento de 2 columnas del Figma: Izquierda (Ejemplos destacados + Foro) / Derecha (Quests y progreso) */}
                  <div className="nexo-bento-home">
                    {/* Columna izquierda */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '30px', minWidth: 0 }}>
                      {/* Ejemplos destacados (2006:296) */}
                      <section>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'baseline',
                            marginBottom: '16px',
                            gap: '12px'
                          }}
                        >
                          <div>
                            <h2 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--nx-ink)', margin: '0 0 4px 0' }}>
                              Del concepto al código
                            </h2>
                            <p style={{ fontSize: '13px', color: 'var(--nx-muted)', margin: 0 }}>
                              Ejemplos publicados por tu profesor para entender, probar y hacer tuyos.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => cambiarSeccionConTransicion('ejemplos')}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: 'var(--nx-accent)',
                              fontSize: '12px',
                              fontWeight: 600,
                              cursor: 'pointer',
                              flexShrink: 0
                            }}
                          >
                            Ver todos →
                          </button>
                        </div>

                        <div className="nexo-grid-2">
                          {ejemplosActivos.slice(0, 2).map((ej, idx) => {
                            const resuelto = Boolean(ejemplosResueltosIds[ej.id]);
                            return (
                              <div
                                key={ej.id}
                                onClick={() => {
                                  setIndiceEjemplo(idx);
                                  cambiarSeccionConTransicion('ejemplos');
                                }}
                                className="nexo-card nexo-card-interactive"
                                style={{
                                  padding: '18px 20px',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  justifyContent: 'space-between',
                                  minHeight: '200px'
                                }}
                              >
                                <div>
                                  <div
                                    style={{
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      alignItems: 'center',
                                      marginBottom: '14px'
                                    }}
                                  >
                                    <div
                                      style={{
                                        width: '38px',
                                        height: '38px',
                                        borderRadius: '10px',
                                        backgroundColor: idx === 0 ? '#f0edff' : '#e5f4f2',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        justifyContent: 'center'
                                      }}
                                    >
                                      <span className="nexo-svg-slot">
                                        <img
                                          src={idx === 0 ? FIGMA_ICONS.topic1 : FIGMA_ICONS.topic2}
                                          alt=""
                                          width={20}
                                          height={20}
                                        />
                                      </span>
                                    </div>
                                    <span
                                      style={{
                                        backgroundColor: resuelto ? '#eaf5c8' : 'var(--nx-surface-pill)',
                                        color: resuelto ? '#465f23' : 'var(--nx-muted)',
                                        fontSize: '10px',
                                        fontWeight: 600,
                                        padding: '4px 10px',
                                        borderRadius: '6px'
                                      }}
                                    >
                                      {resuelto ? `✓ +${ej.puntos || 50} pts` : ej.nivel || 'Básico'}
                                    </span>
                                  </div>

                                  <h3
                                    style={{
                                      fontSize: '17px',
                                      fontWeight: 600,
                                      color: 'var(--nx-ink)',
                                      lineHeight: 1.35,
                                      margin: '0 0 6px 0'
                                    }}
                                  >
                                    {ej.titulo}
                                  </h3>
                                  <p
                                    style={{
                                      fontSize: '12px',
                                      color: 'var(--nx-muted)',
                                      lineHeight: 1.45,
                                      margin: '0 0 14px 0',
                                      display: '-webkit-box',
                                      WebkitLineClamp: 2,
                                      WebkitBoxOrient: 'vertical',
                                      overflow: 'hidden'
                                    }}
                                  >
                                    {ej.contexto}
                                  </p>
                                </div>

                                <div>
                                  <div style={{ height: '1px', backgroundColor: 'var(--nx-divider)', marginBottom: '10px' }} />
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ fontSize: '11px', fontWeight: 500, color: 'var(--nx-muted)' }}>
                                      {ej.unidad} · {ej.tiempoEstimado || '15 min'}
                                    </span>
                                    <span style={{ fontSize: '18px', color: 'var(--nx-accent)', fontWeight: 500 }}>↗</span>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </section>

                      {/* Foro estudiantil en Inicio (2006:298) */}
                      <section>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'baseline',
                            marginBottom: '14px',
                            gap: '12px'
                          }}
                        >
                          <h2 style={{ fontSize: '21px', fontWeight: 700, color: 'var(--nx-ink)', margin: 0 }}>
                            La duda de uno, el avance de todos.
                          </h2>
                          <button
                            type="button"
                            onClick={() => cambiarSeccionConTransicion('foro')}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: 'var(--nx-accent)',
                              fontSize: '12px',
                              fontWeight: 600,
                              cursor: 'pointer',
                              flexShrink: 0
                            }}
                          >
                            Ir al foro →
                          </button>
                        </div>

                        <div className="nexo-card" style={{ overflow: 'hidden' }}>
                          {conversacionesRecientesHome.map((conv, idx) => (
                            <div
                              key={conv.id}
                              onClick={() => {
                                setTematicaForoActiva(conv.idTematica);
                                cambiarSeccionConTransicion('foro');
                              }}
                              style={{
                                padding: '16px 20px',
                                borderBottom:
                                  idx < conversacionesRecientesHome.length - 1 ? '1px solid var(--nx-divider)' : 'none',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: '14px',
                                cursor: 'pointer'
                              }}
                            >
                              <div style={{ minWidth: 0 }}>
                                <p
                                  style={{
                                    fontSize: '9.5px',
                                    fontWeight: 600,
                                    color: '#6553d4',
                                    letterSpacing: '0.4px',
                                    margin: '0 0 4px 0'
                                  }}
                                >
                                  {conv.nombreTematica}
                                </p>
                                <p
                                  style={{
                                    fontSize: '14.5px',
                                    fontWeight: 600,
                                    color: 'var(--nx-ink)',
                                    margin: '0 0 5px 0',
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis'
                                  }}
                                >
                                  {conv.mensaje}
                                </p>
                                <p style={{ fontSize: '11px', color: 'var(--nx-muted)', margin: 0 }}>
                                  Por {conv.autor} · {conv.hora}
                                </p>
                              </div>

                              <div
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  color: 'var(--nx-muted)',
                                  fontSize: '12px',
                                  fontWeight: 500,
                                  flexShrink: 0
                                }}
                              >
                                <span className="nexo-svg-slot">
                                  <img src={FIGMA_ICONS.replies} alt="" width={20} height={20} />
                                </span>
                                <span>{conv.respuestas?.length || 0}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </section>
                    </div>

                    {/* Columna derecha: Quests y progreso (Exacto al nodo 2006:297 de Figma) */}
                    <section>
                      <div style={{ marginBottom: '16px' }}>
                        <h2 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--nx-ink)', margin: '0 0 4px 0' }}>
                          Pequeños retos. Grandes logros.
                        </h2>
                        <p style={{ fontSize: '13px', color: 'var(--nx-muted)', margin: 0 }}>
                          Aprende algo nuevo y suma puntos.
                        </p>
                      </div>

                      <div className="nexo-card" style={{ padding: '22px' }}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: '12px'
                          }}
                        >
                          <span
                            style={{
                              backgroundColor: '#edebff',
                              color: '#5146e5',
                              fontSize: '10px',
                              fontWeight: 600,
                              padding: '5px 11px',
                              borderRadius: '7px'
                            }}
                          >
                            {etiquetaNivelFigma}
                          </span>
                          <span style={{ fontSize: '11px', fontWeight: 500, color: 'var(--nx-muted)' }}>
                            Vas por buen camino
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginBottom: '10px' }}>
                          <span style={{ fontSize: '34px', fontWeight: 700, color: 'var(--nx-ink)', lineHeight: 1.1 }}>
                            {puntosQuests}
                          </span>
                          <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--nx-muted)' }}>
                            / {metaSiguienteNivel} pts
                          </span>
                        </div>

                        {/* Barra de progreso Indigo exacta al Figma */}
                        <div
                          style={{
                            width: '100%',
                            height: '8px',
                            backgroundColor: '#eeeffa',
                            borderRadius: '4px',
                            overflow: 'hidden',
                            marginBottom: '10px'
                          }}
                        >
                          <div
                            style={{
                              width: `${porcentajeBarraNivel}%`,
                              height: '100%',
                              backgroundColor: '#5146e5',
                              borderRadius: '4px',
                              transition: 'width 0.3s ease'
                            }}
                          />
                        </div>

                        <p style={{ fontSize: '12px', color: 'var(--nx-muted)', margin: '0 0 18px 0' }}>
                          A {puntosFaltantesNivel} puntos de tu siguiente nivel.
                        </p>

                        <div style={{ height: '1px', backgroundColor: 'var(--nx-divider)', marginBottom: '16px' }} />

                        <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--nx-ink)', margin: '0 0 12px 0' }}>
                          Quests disponibles
                        </h3>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '16px' }}>
                          {questsActivas.slice(0, 2).map((q, idx) => {
                            const completada = Boolean(respuestasQuests[q.id]);
                            return (
                              <div
                                key={q.id}
                                onClick={() => cambiarSeccionConTransicion('quests')}
                                style={{
                                  backgroundColor: 'var(--nx-surface-subtle)',
                                  borderRadius: '10px',
                                  padding: '13px 14px',
                                  cursor: 'pointer',
                                  border: '1px solid var(--nx-divider)'
                                }}
                              >
                                <div
                                  style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'flex-start',
                                    gap: '8px',
                                    marginBottom: '4px'
                                  }}
                                >
                                  <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--nx-ink)', lineHeight: 1.35 }}>
                                    {q.titulo}
                                  </span>
                                  <span
                                    style={{
                                      backgroundColor: '#eaf5c8',
                                      color: '#465f23',
                                      fontSize: '10px',
                                      fontWeight: 600,
                                      padding: '4px 9px',
                                      borderRadius: '6px',
                                      flexShrink: 0
                                    }}
                                  >
                                    +{q.puntos} pts
                                  </span>
                                </div>
                                <p style={{ fontSize: '11px', color: 'var(--nx-muted)', margin: '0 0 6px 0' }}>
                                  {q.nivel}
                                </p>
                                <span
                                  style={{
                                    fontSize: '10px',
                                    fontWeight: 600,
                                    color: completada ? '#465f23' : idx === 0 ? '#5146e5' : '#177a6b'
                                  }}
                                >
                                  {completada ? '✓ Respondida' : 'Disponible'}
                                </span>
                              </div>
                            );
                          })}
                        </div>

                        <button
                          type="button"
                          onClick={() => cambiarSeccionConTransicion('quests')}
                          style={{
                            width: '100%',
                            height: '38px',
                            backgroundColor: '#5146e5',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '8px',
                            fontSize: '12px',
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                        >
                          Ver las {questsActivas.length} quests →
                        </button>
                      </div>
                    </section>
                  </div>

                  {/* Leaderboard en Tiempo Real sincronizada con Supabase */}
                  <section id="tour-leaderboard" className="nexo-card nexo-section-pad" style={{ padding: '22px 24px' }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '10px',
                        marginBottom: '14px'
                      }}
                    >
                      <div>
                        <span
                          style={{
                            backgroundColor: '#f0eeff',
                            color: '#5146e5',
                            fontSize: '10px',
                            fontWeight: 600,
                            padding: '4px 10px',
                            borderRadius: '999px'
                          }}
                        >
                          CLASIFICACIÓN DE LA COMUNIDAD
                        </span>
                        <h3 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--nx-ink)', margin: '6px 0 0 0' }}>
                          🏆 Leaderboard de Puntos y Rachas
                        </h3>
                      </div>
                      <span
                        style={{
                          backgroundColor: '#f0f5da',
                          color: '#485b22',
                          fontSize: '12px',
                          fontWeight: 600,
                          padding: '6px 12px',
                          borderRadius: '999px'
                        }}
                      >
                        Tu puntaje: {puntosQuests} pts
                      </span>
                    </div>

                    <div className="table-container" style={{ marginBottom: 0 }}>
                      <table
                        className="table is-fullwidth nexo-leaderboard-table"
                        style={{ backgroundColor: 'transparent', fontSize: '13px', marginBottom: 0 }}
                      >
                        <thead>
                          <tr style={{ backgroundColor: '#201b55' }}>
                            <th style={{ color: '#ffffff', padding: '10px 12px', borderRadius: '8px 0 0 0' }}>Posición</th>
                            <th style={{ color: '#ffffff', padding: '10px 12px' }}>Estudiante</th>
                            <th style={{ color: '#ffffff', padding: '10px 12px' }}>Racha</th>
                            <th style={{ color: '#ffffff', padding: '10px 12px' }}>Avance</th>
                            <th style={{ color: '#ffffff', padding: '10px 12px', textAlign: 'right', borderRadius: '0 8px 0 0' }}>
                              Puntos
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {listaLeaderboardOrdenada.map((est, index) => (
                            <tr
                              key={est.id}
                              style={{
                                backgroundColor: est.esUsuarioActual
                                  ? '#f0eeff'
                                  : index % 2 === 0
                                  ? 'var(--nx-surface-subtle)'
                                  : 'var(--nx-surface)',
                                color: est.esUsuarioActual ? '#5146e5' : 'var(--nx-ink)',
                                fontWeight: est.esUsuarioActual ? 700 : 500
                              }}
                            >
                              <td style={{ padding: '10px 12px', borderColor: 'var(--nx-divider)' }}>
                                {index === 0 ? '🥇 #1' : index === 1 ? '🥈 #2' : index === 2 ? '🥉 #3' : `#${index + 1}`}
                              </td>
                              <td style={{ padding: '10px 12px', borderColor: 'var(--nx-divider)' }}>
                                {est.nombre} {est.esUsuarioActual ? '(Tú)' : ''}
                              </td>
                              <td style={{ padding: '10px 12px', borderColor: 'var(--nx-divider)' }}>
                                🔥 {est.racha}d
                              </td>
                              <td style={{ padding: '10px 12px', borderColor: 'var(--nx-divider)' }}>{est.aportes}</td>
                              <td style={{ padding: '10px 12px', borderColor: 'var(--nx-divider)', textAlign: 'right', fontWeight: 700 }}>
                                {est.puntos} pts
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </div>
              )}

              {/* ==============================================================
                  APARTADO 2: EJEMPLOS MODULARES ESTRUCTURADOS POR EL PROFESOR
                  (Respuesta Simple, Respuesta Compleja y/o Bloques de Código)
                  ============================================================== */}
              {seccionActiva === 'ejemplos' && (
                <div id="tour-seccion-ejemplos" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  <div
                    className="codethics-banner-modulo nexo-banner-pad"
                    style={{
                      padding: '22px 26px',
                      color: '#ffffff',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '14px'
                    }}
                  >
                    <div>
                      <span
                        style={{
                          backgroundColor: '#38316e',
                          color: '#d9d6ff',
                          fontSize: '10px',
                          fontWeight: 600,
                          padding: '4px 10px',
                          borderRadius: '999px'
                        }}
                      >
                        DEL CONCEPTO AL CÓDIGO · ESTRUCTURA PERSONALIZADA POR EL DOCENTE
                      </span>
                      <h2 style={{ fontSize: '21px', fontWeight: 700, color: '#ffffff', margin: '8px 0 4px 0' }}>
                        Ejemplos Prácticos de la Cátedra
                      </h2>
                      <p style={{ color: '#cbc8e8', fontSize: '13px', margin: 0 }}>
                        {esDocenteOAdmin
                          ? 'Estructura libremente cada ejemplo eligiendo Respuesta Simple, Respuesta Compleja y/o Bloques de código para ordenar.'
                          : 'Resuelve las actividades configuradas por tu profesor en cada ejemplo para sumar puntos.'}
                      </p>
                    </div>

                    {esDocenteOAdmin && (
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => {
                            if (mostrarFormEjemploDocente && !idEjemploEditando) setMostrarFormEjemploDocente(false);
                            else abrirNuevoFormularioEjemploDocente();
                          }}
                          style={{
                            backgroundColor: '#caef76',
                            color: '#233511',
                            border: 'none',
                            borderRadius: '9px',
                            padding: '9px 15px',
                            fontSize: '12.5px',
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                        >
                          {mostrarFormEjemploDocente && !idEjemploEditando ? 'Cerrar constructor' : '+ Crear y estructurar ejemplo'}
                        </button>
                        {ejemploActual && (
                          <>
                            <button
                              type="button"
                              onClick={() => iniciarEdicionEjemploDocente(ejemploActual)}
                              style={{
                                backgroundColor: '#38316e',
                                color: '#ffffff',
                                border: '1px solid #4b4478',
                                borderRadius: '9px',
                                padding: '9px 13px',
                                fontSize: '12px',
                                fontWeight: 600,
                                cursor: 'pointer'
                              }}
                            >
                              ✏️ Editar actual
                            </button>
                            {ejemplosActivos.length > 1 &&
                              (idEjemploConfirmarEliminar === ejemploActual.id ? (
                                <button
                                  type="button"
                                  onClick={() => eliminarEjemploDocente(ejemploActual.id)}
                                  style={{
                                    backgroundColor: '#dc2626',
                                    color: '#ffffff',
                                    border: 'none',
                                    borderRadius: '9px',
                                    padding: '9px 13px',
                                    fontSize: '12px',
                                    fontWeight: 600,
                                    cursor: 'pointer'
                                  }}
                                >
                                  Confirmar eliminar
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setIdEjemploConfirmarEliminar(ejemploActual.id)}
                                  style={{
                                    backgroundColor: 'rgba(255,255,255,0.12)',
                                    color: '#fecaca',
                                    border: 'none',
                                    borderRadius: '9px',
                                    padding: '9px 13px',
                                    fontSize: '12px',
                                    fontWeight: 600,
                                    cursor: 'pointer'
                                  }}
                                >
                                  🗑️ Eliminar
                                </button>
                              ))}
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {/* ==========================================================
                      CONSTRUCTOR MODULAR DOCENTE DE EJEMPLOS
                      ========================================================== */}
                  {esDocenteOAdmin && mostrarFormEjemploDocente && (
                    <form
                      onSubmit={guardarEjemploDocente}
                      className="nexo-card nexo-section-pad"
                      style={{ padding: '24px 26px', border: '1.5px solid #5146e5' }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                        <div>
                          <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#5146e5', letterSpacing: '0.4px' }}>
                            CONSTRUCTOR PEDAGÓGICO DOCENTE
                          </span>
                          <h3 style={{ margin: '2px 0 0 0', fontSize: '18px', fontWeight: 700, color: 'var(--nx-ink)' }}>
                            {idEjemploEditando ? '✏️ Editar estructura y contenido del ejemplo' : '➕ Diseñar nuevo ejemplo a medida'}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setMostrarFormEjemploDocente(false);
                            setIdEjemploEditando(null);
                          }}
                          style={{
                            background: 'transparent',
                            border: '1px solid var(--nx-border)',
                            borderRadius: '8px',
                            padding: '6px 13px',
                            fontSize: '12px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            color: 'var(--nx-muted)'
                          }}
                        >
                          Cancelar
                        </button>
                      </div>

                      {avisoErrorFormEjemplo && (
                        <div
                          style={{
                            backgroundColor: '#fef2f2',
                            color: '#991b1b',
                            border: '1px solid #fecaca',
                            borderRadius: '10px',
                            padding: '10px 14px',
                            fontSize: '12.5px',
                            fontWeight: 600,
                            marginBottom: '14px'
                          }}
                        >
                          {avisoErrorFormEjemplo}
                        </div>
                      )}

                      {/* PASO A DEL DOCENTE: ELEGIR LA ESTRUCTURA DEL EJEMPLO */}
                      <div
                        style={{
                          backgroundColor: 'var(--nx-invite-bg)',
                          border: '1px solid #d9d6ff',
                          borderRadius: '14px',
                          padding: '16px 18px',
                          marginBottom: '18px'
                        }}
                      >
                        <p style={{ fontSize: '13px', fontWeight: 700, color: 'var(--nx-ink)', margin: '0 0 10px 0' }}>
                          1. Elige cómo quieres estructurar este ejemplo
                        </p>

                        {/* Selección del tipo de respuesta */}
                        <label style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--nx-muted)', display: 'block', marginBottom: '6px' }}>
                          Modalidad de pregunta para el estudiante:
                        </label>
                        <div className="nexo-grid-3" style={{ gap: '10px', marginBottom: '14px' }}>
                          {[
                            {
                              id: 'simple',
                              titulo: 'Respuesta Simple',
                              desc: 'Selección múltiple (A/B/C/D) con confirmación anti-trampa.'
                            },
                            {
                              id: 'compleja',
                              titulo: 'Respuesta Compleja',
                              desc: 'Desarrollo abierto de código o explicación evaluada por criterios.'
                            },
                            {
                              id: 'ninguna',
                              titulo: 'Sin pregunta previa',
                              desc: 'Evaluar directamente con los bloques de código para ordenar.'
                            }
                          ].map((modo) => {
                            const sel = formEjemplo.tipoPregunta === modo.id;
                            return (
                              <button
                                key={modo.id}
                                type="button"
                                onClick={() =>
                                  setFormEjemplo({
                                    ...formEjemplo,
                                    tipoPregunta: modo.id as 'simple' | 'compleja' | 'ninguna',
                                    incluirBloques: modo.id === 'ninguna' ? true : formEjemplo.incluirBloques
                                  })
                                }
                                style={{
                                  textAlign: 'left',
                                  padding: '11px 13px',
                                  borderRadius: '10px',
                                  border: sel ? '2px solid #5146e5' : '1px solid var(--nx-border)',
                                  backgroundColor: sel ? 'var(--nx-surface)' : 'rgba(255,255,255,0.6)',
                                  cursor: 'pointer'
                                }}
                              >
                                <div style={{ fontSize: '13px', fontWeight: 700, color: sel ? '#5146e5' : 'var(--nx-ink)', marginBottom: '3px' }}>
                                  {sel ? '● ' : '○ '}
                                  {modo.titulo}
                                </div>
                                <div style={{ fontSize: '11.5px', color: 'var(--nx-muted)', lineHeight: 1.35 }}>
                                  {modo.desc}
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        {/* Interruptores de Bloques de código, Código de apoyo y Corrida en frío */}
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
                          <label
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '8px',
                              padding: '8px 12px',
                              borderRadius: '9px',
                              backgroundColor: 'var(--nx-surface)',
                              border: formEjemplo.incluirBloques ? '1.5px solid #5146e5' : '1px solid var(--nx-border)',
                              fontSize: '12.5px',
                              fontWeight: 600,
                              color: 'var(--nx-ink)',
                              cursor: 'pointer'
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={formEjemplo.incluirBloques}
                              onChange={(e) => setFormEjemplo({ ...formEjemplo, incluirBloques: e.target.checked })}
                            />
                            <span>🧩 Incluir Bloques de código para ordenar</span>
                          </label>

                          <label
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '8px',
                              padding: '8px 12px',
                              borderRadius: '9px',
                              backgroundColor: 'var(--nx-surface)',
                              border: formEjemplo.incluirCorrida ? '1.5px solid #5146e5' : '1px solid var(--nx-border)',
                              fontSize: '12.5px',
                              fontWeight: 600,
                              color: 'var(--nx-ink)',
                              cursor: 'pointer'
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={formEjemplo.incluirCorrida}
                              onChange={(e) => setFormEjemplo({ ...formEjemplo, incluirCorrida: e.target.checked })}
                            />
                            <span>📊 Incluir tabla de Corrida en frío</span>
                          </label>

                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--nx-muted)' }}>Código de referencia:</span>
                            <select
                              className="input is-small"
                              style={{ width: 'auto', height: '34px', fontWeight: 600 }}
                              value={formEjemplo.modoCodigo}
                              onChange={(e) =>
                                setFormEjemplo({
                                  ...formEjemplo,
                                  modoCodigo: e.target.value as 'comparador' | 'unico' | 'ninguno'
                                })
                              }
                            >
                              <option value="comparador">Comparar Incorrecto vs. Correcto</option>
                              <option value="unico">Mostrar un solo código base</option>
                              <option value="ninguno">Sin código previo (solo actividad)</option>
                            </select>
                          </div>
                        </div>
                      </div>

                      {/* DATOS GENERALES DEL EJEMPLO */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '12px', marginBottom: '12px' }}>
                        <div>
                          <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Unidad / Tema</label>
                          <input
                            className="input is-small"
                            type="text"
                            value={formEjemplo.unidad}
                            onChange={(e) => setFormEjemplo({ ...formEjemplo, unidad: e.target.value })}
                            placeholder="Ej. Flutter Básico · Layouts"
                            required
                          />
                        </div>
                        <div>
                          <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Nivel</label>
                          <select
                            className="input is-small"
                            value={formEjemplo.nivel}
                            onChange={(e) => setFormEjemplo({ ...formEjemplo, nivel: e.target.value })}
                          >
                            <option value="Básico">Básico</option>
                            <option value="Intermedio">Intermedio</option>
                            <option value="Avanzado">Avanzado</option>
                          </select>
                        </div>
                        <div>
                          <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Tiempo estimado</label>
                          <input
                            className="input is-small"
                            type="text"
                            value={formEjemplo.tiempoEstimado}
                            onChange={(e) => setFormEjemplo({ ...formEjemplo, tiempoEstimado: e.target.value })}
                            placeholder="Ej. 15 min"
                          />
                        </div>
                        <div>
                          <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Puntos al completar</label>
                          <input
                            className="input is-small"
                            type="number"
                            min={10}
                            step={10}
                            value={formEjemplo.puntos}
                            onChange={(e) => setFormEjemplo({ ...formEjemplo, puntos: Number(e.target.value) || 50 })}
                            required
                          />
                        </div>
                      </div>

                      <div style={{ marginBottom: '10px' }}>
                        <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Título del Ejemplo</label>
                        <input
                          className="input is-small"
                          type="text"
                          value={formEjemplo.titulo}
                          onChange={(e) => setFormEjemplo({ ...formEjemplo, titulo: e.target.value })}
                          placeholder="Ej. Uso de Expanded o consulta parametrizada con whereArgs"
                          required
                        />
                      </div>

                      <div style={{ marginBottom: '14px' }}>
                        <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Explicación / Contexto teórico</label>
                        <textarea
                          className="textarea is-small"
                          rows={2}
                          value={formEjemplo.contexto}
                          onChange={(e) => setFormEjemplo({ ...formEjemplo, contexto: e.target.value })}
                          placeholder="Describe el caso práctico o instrucciones generales para el estudiante..."
                          required
                        />
                      </div>

                      {/* BLOQUES DE CÓDIGO DE REFERENCIA (SEGÚN MODO ELEGIDO) */}
                      {formEjemplo.modoCodigo === 'comparador' && (
                        <div className="nexo-grid-2" style={{ marginBottom: '14px', gap: '12px' }}>
                          <div>
                            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Código con error común</label>
                            <textarea
                              rows={4}
                              value={formEjemplo.codigoIncorrecto}
                              onChange={(e) => setFormEjemplo({ ...formEjemplo, codigoIncorrecto: e.target.value })}
                              className="codethics-code-block"
                              style={{ width: '100%', fontSize: '12px', padding: '8px' }}
                              placeholder="// Código con fallo o mala práctica..."
                            />
                          </div>
                          <div>
                            <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Código corregido y optimizado</label>
                            <textarea
                              rows={4}
                              value={formEjemplo.codigoCorrecto}
                              onChange={(e) => setFormEjemplo({ ...formEjemplo, codigoCorrecto: e.target.value })}
                              className="codethics-code-block"
                              style={{ width: '100%', fontSize: '12px', padding: '8px' }}
                              placeholder="// Solución correcta de referencia..."
                            />
                          </div>
                        </div>
                      )}

                      {formEjemplo.modoCodigo === 'unico' && (
                        <div style={{ marginBottom: '14px' }}>
                          <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Código base del ejemplo</label>
                          <textarea
                            rows={4}
                            value={formEjemplo.codigoCorrecto}
                            onChange={(e) => setFormEjemplo({ ...formEjemplo, codigoCorrecto: e.target.value })}
                            className="codethics-code-block"
                            style={{ width: '100%', fontSize: '12px', padding: '8px' }}
                            placeholder="// Fragmento de código que el estudiante analizará..."
                          />
                        </div>
                      )}

                      {/* CONFIGURACIÓN DE RESPUESTA SIMPLE (SI EL DOCENTE LA ELIGIÓ) */}
                      {formEjemplo.tipoPregunta === 'simple' && (
                        <div style={{ backgroundColor: 'var(--nx-surface-subtle)', border: '1px solid var(--nx-divider)', padding: '15px', borderRadius: '12px', marginBottom: '14px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                            <span style={{ fontSize: '12.5px', fontWeight: 700, color: '#5146e5' }}>
                              Configuración de Respuesta Simple (Selección múltiple)
                            </span>
                            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                              {formEjemplo.opcionesSimples.length < 4 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const letras = ['a', 'b', 'c', 'd'];
                                    const nuevaLetra = letras[formEjemplo.opcionesSimples.length] || 'd';
                                    setFormEjemplo({
                                      ...formEjemplo,
                                      opcionesSimples: [...formEjemplo.opcionesSimples, { id: nuevaLetra, texto: '' }]
                                    });
                                  }}
                                  style={{
                                    backgroundColor: '#f0eeff',
                                    color: '#5146e5',
                                    border: 'none',
                                    borderRadius: '6px',
                                    padding: '4px 9px',
                                    fontSize: '11.5px',
                                    fontWeight: 600,
                                    cursor: 'pointer'
                                  }}
                                >
                                  + Agregar opción
                                </button>
                              )}
                            </div>
                          </div>

                          <input
                            className="input is-small"
                            type="text"
                            value={formEjemplo.preguntaGuia}
                            onChange={(e) => setFormEjemplo({ ...formEjemplo, preguntaGuia: e.target.value })}
                            placeholder="Escribe aquí la pregunta de selección simple..."
                            style={{ marginBottom: '10px' }}
                          />

                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '10px' }}>
                            {formEjemplo.opcionesSimples.map((op, idx) => (
                              <div key={op.id} className="nexo-opcion-row" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                <label
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '5px',
                                    fontSize: '12px',
                                    fontWeight: 700,
                                    color: formEjemplo.idOpcionSimpleCorrecta === op.id ? '#465f23' : 'var(--nx-muted)',
                                    minWidth: '92px',
                                    cursor: 'pointer'
                                  }}
                                >
                                  <input
                                    type="radio"
                                    name="radio_opcion_simple_correcta"
                                    checked={formEjemplo.idOpcionSimpleCorrecta === op.id}
                                    onChange={() => setFormEjemplo({ ...formEjemplo, idOpcionSimpleCorrecta: op.id })}
                                  />
                                  Opción {op.id.toUpperCase()}
                                </label>
                                <input
                                  className="input is-small"
                                  type="text"
                                  value={op.texto}
                                  onChange={(e) => {
                                    const nuevas = formEjemplo.opcionesSimples.map((item, i) =>
                                      i === idx ? { ...item, texto: e.target.value } : item
                                    );
                                    setFormEjemplo({ ...formEjemplo, opcionesSimples: nuevas });
                                  }}
                                  placeholder={`Texto de la opción ${op.id.toUpperCase()}${formEjemplo.idOpcionSimpleCorrecta === op.id ? ' (Correcta)' : ''}`}
                                />
                                {formEjemplo.opcionesSimples.length > 2 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const letras = ['a', 'b', 'c', 'd'];
                                      const filtradas = formEjemplo.opcionesSimples
                                        .filter((_, i) => i !== idx)
                                        .map((item, i) => ({ ...item, id: letras[i] }));
                                      setFormEjemplo({
                                        ...formEjemplo,
                                        opcionesSimples: filtradas,
                                        idOpcionSimpleCorrecta: filtradas.some((f) => f.id === formEjemplo.idOpcionSimpleCorrecta)
                                          ? formEjemplo.idOpcionSimpleCorrecta
                                          : 'a'
                                      });
                                    }}
                                    style={{
                                      backgroundColor: '#fee2e2',
                                      color: '#991b1b',
                                      border: 'none',
                                      borderRadius: '6px',
                                      padding: '4px 8px',
                                      fontSize: '11px',
                                      fontWeight: 700,
                                      cursor: 'pointer'
                                    }}
                                  >
                                    ✕
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>

                          <div className="nexo-grid-2" style={{ gap: '10px' }}>
                            <input
                              className="input is-small"
                              type="text"
                              value={formEjemplo.retroSimpleCorrecta}
                              onChange={(e) => setFormEjemplo({ ...formEjemplo, retroSimpleCorrecta: e.target.value })}
                              placeholder="Retroalimentación cuando acierta..."
                            />
                            <input
                              className="input is-small"
                              type="text"
                              value={formEjemplo.retroSimpleIncorrecta}
                              onChange={(e) => setFormEjemplo({ ...formEjemplo, retroSimpleIncorrecta: e.target.value })}
                              placeholder="Retroalimentación cuando falla..."
                            />
                          </div>
                        </div>
                      )}

                      {/* CONFIGURACIÓN DE RESPUESTA COMPLEJA (SI EL DOCENTE LA ELIGIÓ) */}
                      {formEjemplo.tipoPregunta === 'compleja' && (
                        <div style={{ backgroundColor: 'var(--nx-surface-subtle)', border: '1px solid var(--nx-divider)', padding: '15px', borderRadius: '12px', marginBottom: '14px' }}>
                          <p style={{ fontSize: '12.5px', fontWeight: 700, color: '#5146e5', margin: '0 0 8px 0' }}>
                            Configuración de Respuesta Compleja (Desarrollo de código o justificación técnica)
                          </p>
                          <div style={{ marginBottom: '8px' }}>
                            <label style={{ fontSize: '11.5px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                              Consigna o problema abierto que el estudiante debe redactar o programar:
                            </label>
                            <textarea
                              className="textarea is-small"
                              rows={2}
                              value={formEjemplo.preguntaCompleja}
                              onChange={(e) => setFormEjemplo({ ...formEjemplo, preguntaCompleja: e.target.value })}
                              placeholder="Ej. Escribe la consulta segura con db.query usando where y whereArgs para filtrar por correo, y explica por qué evita inyección SQL."
                            />
                          </div>
                          <div style={{ marginBottom: '8px' }}>
                            <label style={{ fontSize: '11.5px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                              Palabras clave o fragmentos esperados en su respuesta (separados por coma):
                            </label>
                            <input
                              className="input is-small"
                              type="text"
                              value={formEjemplo.criteriosComplejaTexto}
                              onChange={(e) => setFormEjemplo({ ...formEjemplo, criteriosComplejaTexto: e.target.value })}
                              placeholder="Ej. db.query, where, ?, whereArgs"
                            />
                          </div>
                          <div>
                            <label style={{ fontSize: '11.5px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                              Solución modelo del profesor (se muestra tras responder para autoevaluación):
                            </label>
                            <textarea
                              rows={3}
                              value={formEjemplo.solucionModeloCompleja}
                              onChange={(e) => setFormEjemplo({ ...formEjemplo, solucionModeloCompleja: e.target.value })}
                              className="codethics-code-block"
                              style={{ width: '100%', fontSize: '12px', padding: '8px' }}
                              placeholder="// Escribe aquí la respuesta o código modelo que verá el estudiante al enviar..."
                            />
                          </div>
                        </div>
                      )}

                      {/* CONFIGURACIÓN DE BLOQUES DE CÓDIGO PARA ORDENAR (SI EL DOCENTE LO ACTIVÓ) */}
                      {formEjemplo.incluirBloques && (
                        <div style={{ backgroundColor: 'var(--nx-surface-subtle)', border: '1px solid var(--nx-divider)', padding: '15px', borderRadius: '12px', marginBottom: '14px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                            <div>
                              <span style={{ fontSize: '12.5px', fontWeight: 700, color: '#5146e5' }}>
                                🧩 Bloques de código para ordenar (escríbelos en su orden correcto; el sistema los mezclará)
                              </span>
                            </div>
                            <div style={{ display: 'flex', gap: '6px' }}>
                              {formEjemplo.bloquesOrdenados.length < 8 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setFormEjemplo({
                                      ...formEjemplo,
                                      bloquesOrdenados: [...formEjemplo.bloquesOrdenados, '']
                                    })
                                  }
                                  style={{
                                    backgroundColor: '#f0eeff',
                                    color: '#5146e5',
                                    border: 'none',
                                    borderRadius: '6px',
                                    padding: '4px 9px',
                                    fontSize: '11.5px',
                                    fontWeight: 600,
                                    cursor: 'pointer'
                                  }}
                                >
                                  + Agregar bloque al orden
                                </button>
                              )}
                              {formEjemplo.bloquesDistractores.length < 3 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setFormEjemplo({
                                      ...formEjemplo,
                                      bloquesDistractores: [...formEjemplo.bloquesDistractores, '']
                                    })
                                  }
                                  style={{
                                    backgroundColor: '#fef3c7',
                                    color: '#92400e',
                                    border: 'none',
                                    borderRadius: '6px',
                                    padding: '4px 9px',
                                    fontSize: '11.5px',
                                    fontWeight: 600,
                                    cursor: 'pointer'
                                  }}
                                >
                                  + Bloque distractor
                                </button>
                              )}
                            </div>
                          </div>

                          <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', marginBottom: '10px' }}>
                            {formEjemplo.bloquesOrdenados.map((blq, idx) => (
                              <div key={idx} className="nexo-bloque-row" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                <span
                                  style={{
                                    backgroundColor: '#5146e5',
                                    color: '#ffffff',
                                    fontSize: '11px',
                                    fontWeight: 700,
                                    padding: '4px 8px',
                                    borderRadius: '6px',
                                    minWidth: '68px',
                                    textAlign: 'center'
                                  }}
                                >
                                  Orden #{idx + 1}
                                </span>
                                <input
                                  className="input is-small"
                                  type="text"
                                  value={blq}
                                  onChange={(e) => {
                                    const copia = [...formEjemplo.bloquesOrdenados];
                                    copia[idx] = e.target.value;
                                    setFormEjemplo({ ...formEjemplo, bloquesOrdenados: copia });
                                  }}
                                  style={{ fontFamily: '"JetBrains Mono", Consolas, monospace', fontSize: '12px' }}
                                  placeholder={`Línea o bloque de código #${idx + 1}...`}
                                />
                                {formEjemplo.bloquesOrdenados.length > 2 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setFormEjemplo({
                                        ...formEjemplo,
                                        bloquesOrdenados: formEjemplo.bloquesOrdenados.filter((_, i) => i !== idx)
                                      })
                                    }
                                    style={{
                                      backgroundColor: '#fee2e2',
                                      color: '#991b1b',
                                      border: 'none',
                                      borderRadius: '6px',
                                      padding: '4px 8px',
                                      fontSize: '11px',
                                      fontWeight: 700,
                                      cursor: 'pointer'
                                    }}
                                  >
                                    ✕
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>

                          {formEjemplo.bloquesDistractores.map((dist, idx) => (
                            <div key={idx} className="nexo-bloque-row" style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '6px' }}>
                              <span
                                style={{
                                  backgroundColor: '#fef3c7',
                                  color: '#92400e',
                                  fontSize: '10.5px',
                                  fontWeight: 700,
                                  padding: '4px 8px',
                                  borderRadius: '6px',
                                  minWidth: '68px',
                                  textAlign: 'center'
                                }}
                              >
                                Trampa
                              </span>
                              <input
                                className="input is-small"
                                type="text"
                                value={dist}
                                onChange={(e) => {
                                  const copia = [...formEjemplo.bloquesDistractores];
                                  copia[idx] = e.target.value;
                                  setFormEjemplo({ ...formEjemplo, bloquesDistractores: copia });
                                }}
                                style={{ fontFamily: '"JetBrains Mono", Consolas, monospace', fontSize: '12px' }}
                                placeholder="Opcional: línea incorrecta que el estudiante debe descartar..."
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setFormEjemplo({
                                    ...formEjemplo,
                                    bloquesDistractores: formEjemplo.bloquesDistractores.filter((_, i) => i !== idx)
                                  })
                                }
                                style={{
                                  backgroundColor: '#fee2e2',
                                  color: '#991b1b',
                                  border: 'none',
                                  borderRadius: '6px',
                                  padding: '4px 8px',
                                  fontSize: '11px',
                                  fontWeight: 700,
                                  cursor: 'pointer'
                                }}
                              >
                                ✕
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* CONFIGURACIÓN DE CORRIDA EN FRÍO OPCIONAL */}
                      {formEjemplo.incluirCorrida && (
                        <div style={{ backgroundColor: 'var(--nx-surface-subtle)', border: '1px solid var(--nx-divider)', padding: '15px', borderRadius: '12px', marginBottom: '16px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                            <span style={{ fontSize: '12.5px', fontWeight: 700, color: '#5146e5' }}>
                              📊 Tabla de Corrida en frío paso a paso
                            </span>
                            {formEjemplo.pasosCorrida.length < 6 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setFormEjemplo({
                                    ...formEjemplo,
                                    pasosCorrida: [...formEjemplo.pasosCorrida, { entrada: '', estado: '', salida: '' }]
                                  })
                                }
                                style={{
                                  backgroundColor: '#f0eeff',
                                  color: '#5146e5',
                                  border: 'none',
                                  borderRadius: '6px',
                                  padding: '4px 9px',
                                  fontSize: '11.5px',
                                  fontWeight: 600,
                                  cursor: 'pointer'
                                }}
                              >
                                + Agregar paso
                              </button>
                            )}
                          </div>
                          {formEjemplo.pasosCorrida.map((paso, idx) => (
                            <div key={idx} className="nexo-corrida-edit-row">
                              <input
                                className="input is-small"
                                type="text"
                                value={paso.entrada}
                                onChange={(e) => {
                                  const copia = [...formEjemplo.pasosCorrida];
                                  copia[idx] = { ...copia[idx], entrada: e.target.value };
                                  setFormEjemplo({ ...formEjemplo, pasosCorrida: copia });
                                }}
                                placeholder={`Paso ${idx + 1}: Entrada`}
                              />
                              <input
                                className="input is-small"
                                type="text"
                                value={paso.estado}
                                onChange={(e) => {
                                  const copia = [...formEjemplo.pasosCorrida];
                                  copia[idx] = { ...copia[idx], estado: e.target.value };
                                  setFormEjemplo({ ...formEjemplo, pasosCorrida: copia });
                                }}
                                placeholder="Estado en memoria"
                              />
                              <input
                                className="input is-small"
                                type="text"
                                value={paso.salida}
                                onChange={(e) => {
                                  const copia = [...formEjemplo.pasosCorrida];
                                  copia[idx] = { ...copia[idx], salida: e.target.value };
                                  setFormEjemplo({ ...formEjemplo, pasosCorrida: copia });
                                }}
                                placeholder="Resultado"
                              />
                              {formEjemplo.pasosCorrida.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setFormEjemplo({
                                      ...formEjemplo,
                                      pasosCorrida: formEjemplo.pasosCorrida.filter((_, i) => i !== idx)
                                    })
                                  }
                                  style={{
                                    backgroundColor: '#fee2e2',
                                    color: '#991b1b',
                                    border: 'none',
                                    borderRadius: '6px',
                                    padding: '0 8px',
                                    fontWeight: 700,
                                    cursor: 'pointer'
                                  }}
                                >
                                  ✕
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={guardandoEjemploDocente}
                        style={{
                          backgroundColor: '#5146e5',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '9px',
                          padding: '10px 20px',
                          fontSize: '13px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        {guardandoEjemploDocente
                          ? 'Guardando ejemplo...'
                          : idEjemploEditando
                          ? 'Guardar estructura y cambios del ejemplo'
                          : 'Publicar ejemplo estructurado para los estudiantes'}
                      </button>
                    </form>
                  )}

                  {/* Selector de Ejemplos disponibles */}
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {ejemplosActivos.map((ej, idx) => {
                      const activo = indiceEjemplo === idx;
                      const resuelto = Boolean(ejemplosResueltosIds[ej.id]);
                      const ptsEjCard = ej.puntos || 50;
                      return (
                        <button
                          key={ej.id}
                          type="button"
                          onClick={() => {
                            setIndiceEjemplo(idx);
                            setSeleccionBorradorGuia(null);
                            setBloquesSeleccionados([]);
                            setMensajeValidacionBloques(null);
                            setPasoCorridaActual(0);
                          }}
                          style={{
                            padding: '8px 14px',
                            borderRadius: '9px',
                            border: activo ? '1.5px solid #5146e5' : '1px solid var(--nx-border)',
                            backgroundColor: activo ? '#f0eeff' : 'var(--nx-surface)',
                            color: activo ? '#5146e5' : 'var(--nx-ink)',
                            fontSize: '12.5px',
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                        >
                          Ejemplo {String(idx + 1).padStart(2, '0')} {resuelto ? `✓ (+${ptsEjCard} pts)` : ''}
                        </button>
                      );
                    })}
                  </div>

                  {/* ==========================================================
                      VISTA ADAPTATIVA DEL EJEMPLO SEGÚN LA ESTRUCTURA DEL DOCENTE
                      ========================================================== */}
                  {ejemploActual && (() => {
                    const modoCod = ejemploActual.modoCodigo || 'comparador';
                    const tipoPreg = ejemploActual.tipoPregunta || 'simple';
                    const usaBloques = ejemploActual.incluirBloques !== undefined ? Boolean(ejemploActual.incluirBloques) : true;
                    const usaCorrida = ejemploActual.incluirCorrida !== undefined ? Boolean(ejemploActual.incluirCorrida) : true;
                    const puntosDeEsteEjemplo = Math.max(10, Number(ejemploActual.puntos) || 50);
                    const yaCompletadoTotal = Boolean(ejemplosResueltosIds[ejemploActual.id]);

                    const guiaSimpleConfirmada = guiasConfirmadasPorEjemplo[ejemploActual.id] || null;
                    const evalComplejaActual = evaluacionesComplejasPorEjemplo[ejemploActual.id] || null;
                    const preguntaActualAprobada =
                      tipoPreg === 'ninguna'
                        ? true
                        : tipoPreg === 'simple'
                        ? Boolean(guiaSimpleConfirmada?.esCorrecta)
                        : Boolean(evalComplejaActual?.aprobada);
                    const bloquesActualesAprobados = Boolean(bloquesAprobadosPorEjemplo[ejemploActual.id] || yaCompletadoTotal);

                    return (
                      <div className="nexo-card nexo-section-pad" style={{ position: 'relative', padding: '24px 26px' }}>
                        <BotonGlosarioSintaxis
                          id="tour-boton-ayuda"
                          texto={[
                            ejemploActual.unidad,
                            ejemploActual.titulo,
                            ejemploActual.codigoRiesgosoIA,
                            ejemploActual.codigoEticoAuditado,
                            ejemploActual.preguntaCompleja
                          ].join(' ')}
                        />

                        {/* Etiquetas de metadatos y estructura elegida por el profesor */}
                        <div style={{ display: 'flex', gap: '7px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '8px', paddingRight: '34px' }}>
                          <span
                            style={{
                              backgroundColor: '#eaf5c8',
                              color: '#465f23',
                              fontSize: '10.5px',
                              fontWeight: 700,
                              padding: '3px 9px',
                              borderRadius: '6px'
                            }}
                          >
                            {yaCompletadoTotal ? `✓ Completado (+${puntosDeEsteEjemplo} pts)` : `+${puntosDeEsteEjemplo} pts`}
                          </span>
                          <span
                            style={{
                              backgroundColor: '#f0eeff',
                              color: '#5146e5',
                              fontSize: '10.5px',
                              fontWeight: 600,
                              padding: '3px 9px',
                              borderRadius: '6px'
                            }}
                          >
                            {ejemploActual.unidad}
                          </span>
                          <span
                            style={{
                              backgroundColor: 'var(--nx-surface-pill)',
                              color: 'var(--nx-muted)',
                              fontSize: '10.5px',
                              fontWeight: 600,
                              padding: '3px 9px',
                              borderRadius: '6px'
                            }}
                          >
                            {ejemploActual.nivel || 'Básico'}
                          </span>
                          {tipoPreg === 'simple' && (
                            <span style={{ backgroundColor: '#eaf4fe', color: '#2a6da7', fontSize: '10px', fontWeight: 600, padding: '3px 8px', borderRadius: '6px' }}>
                              Respuesta simple
                            </span>
                          )}
                          {tipoPreg === 'compleja' && (
                            <span style={{ backgroundColor: '#f1edff', color: '#6b4db2', fontSize: '10px', fontWeight: 600, padding: '3px 8px', borderRadius: '6px' }}>
                              Respuesta compleja
                            </span>
                          )}
                          {usaBloques && (
                            <span style={{ backgroundColor: '#e5f4f2', color: '#177a6b', fontSize: '10px', fontWeight: 600, padding: '3px 8px', borderRadius: '6px' }}>
                              Bloques de código
                            </span>
                          )}
                        </div>

                        <h2 style={{ fontSize: '20px', fontWeight: 700, color: 'var(--nx-ink)', margin: '4px 0 8px 0', paddingRight: '30px' }}>
                          {ejemploActual.titulo}
                        </h2>
                        <p style={{ fontSize: '13.5px', color: 'var(--nx-muted)', lineHeight: 1.55, margin: '0 0 18px 0' }}>
                          {ejemploActual.contexto}
                        </p>

                        {/* SECCIÓN DE CÓDIGO DE REFERENCIA (COMPARADOR O ÚNICO) */}
                        {modoCod === 'comparador' && (ejemploActual.codigoRiesgosoIA || ejemploActual.codigoEticoAuditado) && (
                          <div className="nexo-grid-2" style={{ marginBottom: '20px' }}>
                            <div className="nexo-editor-window">
                              <div className="nexo-editor-topbar">
                                <span style={{ color: '#fca5a5', fontSize: '11px', fontWeight: 600 }}>
                                  ⚠️ Código con error común
                                </span>
                              </div>
                              <pre style={{ margin: 0, padding: '14px', fontSize: '12px', color: '#dde0f9', background: 'transparent', overflowX: 'auto' }}>
                                {ejemploActual.codigoRiesgosoIA}
                              </pre>
                            </div>

                            <div className="nexo-editor-window">
                              <div className="nexo-editor-topbar">
                                <span style={{ color: '#caef76', fontSize: '11px', fontWeight: 600 }}>
                                  ✓ Código corregido y optimizado
                                </span>
                              </div>
                              <pre style={{ margin: 0, padding: '14px', fontSize: '12px', color: '#dde0f9', background: 'transparent', overflowX: 'auto' }}>
                                {ejemploActual.codigoEticoAuditado}
                              </pre>
                            </div>
                          </div>
                        )}

                        {modoCod === 'unico' && ejemploActual.codigoEticoAuditado && (
                          <div className="nexo-editor-window" style={{ marginBottom: '20px' }}>
                            <div className="nexo-editor-topbar">
                              <span style={{ color: '#caef76', fontSize: '11px', fontWeight: 600 }}>
                                Código de referencia del ejemplo
                              </span>
                            </div>
                            <pre style={{ margin: 0, padding: '14px', fontSize: '12px', color: '#dde0f9', background: 'transparent', overflowX: 'auto' }}>
                              {ejemploActual.codigoEticoAuditado}
                            </pre>
                          </div>
                        )}

                        {/* MODALIDAD 1: RESPUESTA SIMPLE (SELECCIÓN MÚLTIPLE CON BOTÓN OBLIGATORIO RESPONDER) */}
                        {tipoPreg === 'simple' && (
                          <div
                            style={{
                              backgroundColor: 'var(--nx-surface-subtle)',
                              border: '1px solid var(--nx-divider)',
                              borderRadius: '12px',
                              padding: '16px 18px',
                              marginBottom: usaBloques || usaCorrida ? '16px' : 0
                            }}
                          >
                            <p style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--nx-ink)', margin: '0 0 10px 0' }}>
                              Actividad de Respuesta Simple — {ejemploActual.preguntaGuia}
                            </p>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                              {ejemploActual.opcionesGuia.map((op: any) => {
                                const yaRespondio = Boolean(guiaSimpleConfirmada);
                                const marcada = !yaRespondio && seleccionBorradorGuia === op.id;
                                const enviada = yaRespondio && guiaSimpleConfirmada.id === op.id;
                                let bg = 'var(--nx-surface)';
                                let color = 'var(--nx-ink)';
                                let border = '1px solid var(--nx-border)';
                                if (marcada) {
                                  bg = '#f0eeff';
                                  color = '#5146e5';
                                  border = '2px solid #5146e5';
                                } else if (enviada) {
                                  bg = op.esCorrecta ? '#eaf5c8' : '#fee2e2';
                                  color = op.esCorrecta ? '#233511' : '#991b1b';
                                  border = op.esCorrecta ? '2px solid #465f23' : '2px solid #dc2626';
                                }
                                return (
                                  <button
                                    key={op.id}
                                    type="button"
                                    disabled={yaRespondio}
                                    className="codethics-option-btn"
                                    onClick={() => {
                                      if (!yaRespondio) setSeleccionBorradorGuia(op.id);
                                    }}
                                    style={{
                                      textAlign: 'left',
                                      padding: '10px 14px',
                                      borderRadius: '9px',
                                      border,
                                      backgroundColor: bg,
                                      color,
                                      fontWeight: 600,
                                      fontSize: '13px',
                                      cursor: yaRespondio ? 'default' : 'pointer'
                                    }}
                                  >
                                    {op.id.toUpperCase()}) {op.texto}
                                  </button>
                                );
                              })}
                            </div>

                            {!guiaSimpleConfirmada ? (
                              <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                                <button
                                  type="button"
                                  disabled={!seleccionBorradorGuia}
                                  onClick={() => {
                                    const obj = ejemploActual.opcionesGuia.find((o: any) => o.id === seleccionBorradorGuia);
                                    if (!obj) return;
                                    setGuiasConfirmadasPorEjemplo({
                                      ...guiasConfirmadasPorEjemplo,
                                      [ejemploActual.id]: obj
                                    });
                                    if (obj.esCorrecta) {
                                      registrarCompletadoEjemploSiAplica(ejemploActual, true, bloquesActualesAprobados);
                                    }
                                  }}
                                  style={{
                                    backgroundColor: seleccionBorradorGuia ? '#5146e5' : '#a5a8be',
                                    color: '#ffffff',
                                    border: 'none',
                                    borderRadius: '8px',
                                    padding: '8px 18px',
                                    fontSize: '12.5px',
                                    fontWeight: 600,
                                    cursor: seleccionBorradorGuia ? 'pointer' : 'not-allowed'
                                  }}
                                >
                                  RESPONDER
                                </button>
                                <span style={{ fontSize: '12px', color: 'var(--nx-muted)' }}>
                                  Selecciona una opción y confirma con «RESPONDER».
                                </span>
                              </div>
                            ) : (
                              <div
                                style={{
                                  marginTop: '10px',
                                  padding: '10px 12px',
                                  borderRadius: '8px',
                                  backgroundColor: guiaSimpleConfirmada.esCorrecta ? '#eaf5c8' : '#fef3c7',
                                  color: guiaSimpleConfirmada.esCorrecta ? '#233511' : '#92400e',
                                  fontSize: '12.5px',
                                  fontWeight: 600,
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  gap: '10px',
                                  flexWrap: 'wrap'
                                }}
                              >
                                <span>
                                  {guiaSimpleConfirmada.retroalimentacion}
                                  {!usaBloques && guiaSimpleConfirmada.esCorrecta
                                    ? ` (+${puntosDeEsteEjemplo} pts acreditados)`
                                    : ''}
                                </span>
                                {!guiaSimpleConfirmada.esCorrecta && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const copia = { ...guiasConfirmadasPorEjemplo };
                                      delete copia[ejemploActual.id];
                                      setGuiasConfirmadasPorEjemplo(copia);
                                      setSeleccionBorradorGuia(null);
                                    }}
                                    style={{
                                      backgroundColor: '#ffffff',
                                      color: '#92400e',
                                      border: '1px solid #f59e0b',
                                      borderRadius: '6px',
                                      padding: '4px 10px',
                                      fontSize: '11.5px',
                                      fontWeight: 600,
                                      cursor: 'pointer'
                                    }}
                                  >
                                    Intentar de nuevo
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        {/* MODALIDAD 2: RESPUESTA COMPLEJA (DESARROLLO DE CÓDIGO / EXPLICACIÓN TÉCNICA) */}
                        {tipoPreg === 'compleja' && (
                          <div
                            style={{
                              backgroundColor: 'var(--nx-surface-subtle)',
                              border: '1px solid var(--nx-divider)',
                              borderRadius: '12px',
                              padding: '16px 18px',
                              marginBottom: usaBloques || usaCorrida ? '16px' : 0
                            }}
                          >
                            <p style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--nx-ink)', margin: '0 0 6px 0' }}>
                              Actividad de Respuesta Compleja — {ejemploActual.preguntaCompleja}
                            </p>
                            {Array.isArray(ejemploActual.criteriosCompleja) && ejemploActual.criteriosCompleja.length > 0 && (
                              <p style={{ fontSize: '11.5px', color: 'var(--nx-muted)', margin: '0 0 8px 0' }}>
                                Asegúrate de incluir o emplear los conceptos clave requeridos ({ejemploActual.criteriosCompleja.length} criterio(s) técnicos).
                              </p>
                            )}

                            <textarea
                              rows={4}
                              disabled={Boolean(evalComplejaActual?.aprobada)}
                              value={textosRespuestaCompleja[ejemploActual.id] || ''}
                              onChange={(e) =>
                                setTextosRespuestaCompleja({
                                  ...textosRespuestaCompleja,
                                  [ejemploActual.id]: e.target.value
                                })
                              }
                              className="codethics-code-block"
                              style={{ width: '100%', fontSize: '12.5px', padding: '10px 12px', marginBottom: '10px' }}
                              placeholder="// Escribe aquí tu código o desarrollo técnico completo y luego pulsa RESPONDER..."
                            />

                            {!evalComplejaActual?.aprobada && (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                                <button
                                  type="button"
                                  disabled={!(textosRespuestaCompleja[ejemploActual.id] || '').trim()}
                                  onClick={() => {
                                    const textoAlumno = String(textosRespuestaCompleja[ejemploActual.id] || '').trim();
                                    const criterios: string[] = Array.isArray(ejemploActual.criteriosCompleja)
                                      ? ejemploActual.criteriosCompleja
                                      : [];
                                    const cumplidos = criterios.filter((c) =>
                                      textoAlumno.toLowerCase().includes(c.toLowerCase())
                                    );
                                    const faltantes = criterios.filter(
                                      (c) => !textoAlumno.toLowerCase().includes(c.toLowerCase())
                                    );
                                    const aprobada =
                                      criterios.length === 0
                                        ? textoAlumno.length >= 15
                                        : cumplidos.length === criterios.length;

                                    const resultadoEval = {
                                      aprobada,
                                      cumplidos,
                                      faltantes,
                                      mensaje: aprobada
                                        ? `✓ ¡Respuesta compleja aprobada! Cumpliste todos los criterios técnicos del docente${
                                            !usaBloques ? ` (+${puntosDeEsteEjemplo} pts)` : ''
                                          }.`
                                        : criterios.length === 0
                                        ? 'Desarrolla un poco más tu respuesta técnica (mínimo 15 caracteres).'
                                        : `Tu respuesta aún no incluye todos los elementos esperados (${cumplidos.length}/${criterios.length}). Revisa: ${faltantes.join(', ')}.`
                                    };
                                    setEvaluacionesComplejasPorEjemplo({
                                      ...evaluacionesComplejasPorEjemplo,
                                      [ejemploActual.id]: resultadoEval
                                    });
                                    if (aprobada) {
                                      registrarCompletadoEjemploSiAplica(ejemploActual, true, bloquesActualesAprobados);
                                    }
                                  }}
                                  style={{
                                    backgroundColor: (textosRespuestaCompleja[ejemploActual.id] || '').trim()
                                      ? '#5146e5'
                                      : '#a5a8be',
                                    color: '#ffffff',
                                    border: 'none',
                                    borderRadius: '8px',
                                    padding: '8px 18px',
                                    fontSize: '12.5px',
                                    fontWeight: 600,
                                    cursor: (textosRespuestaCompleja[ejemploActual.id] || '').trim()
                                      ? 'pointer'
                                      : 'not-allowed'
                                  }}
                                >
                                  RESPONDER
                                </button>
                                <span style={{ fontSize: '12px', color: 'var(--nx-muted)' }}>
                                  Redacta tu solución y pulsa «RESPONDER» para evaluarla.
                                </span>
                              </div>
                            )}

                            {evalComplejaActual && (
                              <div style={{ marginTop: '10px' }}>
                                <div
                                  style={{
                                    padding: '10px 12px',
                                    borderRadius: '8px',
                                    backgroundColor: evalComplejaActual.aprobada ? '#eaf5c8' : '#fef3c7',
                                    color: evalComplejaActual.aprobada ? '#233511' : '#92400e',
                                    fontSize: '12.5px',
                                    fontWeight: 600,
                                    marginBottom: evalComplejaActual.aprobada && ejemploActual.solucionModeloCompleja ? '10px' : 0
                                  }}
                                >
                                  {evalComplejaActual.mensaje}
                                </div>

                                {evalComplejaActual.aprobada && ejemploActual.solucionModeloCompleja && (
                                  <div className="nexo-editor-window">
                                    <div className="nexo-editor-topbar">
                                      <span style={{ color: '#caef76', fontSize: '11px', fontWeight: 600 }}>
                                        Solución modelo del profesor
                                      </span>
                                    </div>
                                    <pre style={{ margin: 0, padding: '12px 14px', fontSize: '12px', color: '#dde0f9', background: 'transparent', overflowX: 'auto' }}>
                                      {ejemploActual.solucionModeloCompleja}
                                    </pre>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}

                        {/* MODALIDAD 3: BLOQUES DE CÓDIGO PARA ORDENAR (SI EL DOCENTE LO ACTIVÓ) */}
                        {usaBloques && (
                          <div
                            style={{
                              backgroundColor: 'var(--nx-surface-subtle)',
                              border: '1px solid var(--nx-divider)',
                              borderRadius: '12px',
                              padding: '16px 18px',
                              marginBottom: usaCorrida ? '16px' : 0
                            }}
                          >
                            <p style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--nx-ink)', margin: '0 0 4px 0' }}>
                              🧩 Ordena los bloques de código ({ejemploActual.ordenCorrecto.length} bloques requeridos)
                            </p>
                            <p style={{ fontSize: '12px', color: 'var(--nx-muted)', margin: '0 0 10px 0' }}>
                              Haz clic en cada bloque en el orden correcto para ensamblar el código (puedes hacer clic sobre una línea ensamblada para quitarla).
                            </p>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', marginBottom: '12px' }}>
                              {ejemploActual.bloquesDesordenados.map((b: any) => {
                                const yaAgregado = bloquesSeleccionados.some((item) => item.id === b.id);
                                return (
                                  <button
                                    key={b.id}
                                    type="button"
                                    disabled={yaAgregado}
                                    onClick={() => setBloquesSeleccionados([...bloquesSeleccionados, b])}
                                    style={{
                                      textAlign: 'left',
                                      padding: '9px 13px',
                                      borderRadius: '8px',
                                      border: '1px solid var(--nx-border)',
                                      backgroundColor: yaAgregado ? '#f0eeff' : 'var(--nx-surface)',
                                      color: yaAgregado ? '#5146e5' : 'var(--nx-ink)',
                                      fontFamily: '"JetBrains Mono", Consolas, monospace',
                                      fontWeight: 600,
                                      fontSize: '12px',
                                      whiteSpace: 'pre-wrap',
                                      overflowWrap: 'anywhere',
                                      wordBreak: 'break-word',
                                      maxWidth: '100%',
                                      cursor: yaAgregado ? 'not-allowed' : 'pointer',
                                      opacity: yaAgregado ? 0.65 : 1
                                    }}
                                  >
                                    {b.fragmento}
                                  </button>
                                );
                              })}
                            </div>

                            <div className="codethics-code-block" style={{ padding: '12px 14px', marginBottom: '10px' }}>
                              <p style={{ fontSize: '11px', color: '#caef76', fontWeight: 600, margin: '0 0 6px 0' }}>
                                CÓDIGO ENSAMBLADO ({bloquesSeleccionados.length} / {ejemploActual.ordenCorrecto.length}):
                              </p>
                              {bloquesSeleccionados.length === 0 ? (
                                <p style={{ fontSize: '12px', margin: 0, color: '#cbc8e8' }}>
                                  Selecciona arriba los bloques de código en el orden adecuado...
                                </p>
                              ) : (
                                bloquesSeleccionados.map((b, i) => (
                                  <div
                                    key={b.id}
                                    onClick={() =>
                                      setBloquesSeleccionados(bloquesSeleccionados.filter((item) => item.id !== b.id))
                                    }
                                    title="Haz clic para quitar esta línea"
                                    style={{
                                      fontSize: '12px',
                                      marginBottom: '4px',
                                      color: '#ffffff',
                                      cursor: 'pointer',
                                      padding: '3px 6px',
                                      borderRadius: '5px',
                                      backgroundColor: 'rgba(255,255,255,0.05)'
                                    }}
                                  >
                                    <span style={{ color: '#9da5c0', marginRight: '8px' }}>
                                      {String(i + 1).padStart(2, '0')}
                                    </span>
                                    {b.fragmento}
                                  </div>
                                ))
                              )}
                            </div>

                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                onClick={() => {
                                  const ids = bloquesSeleccionados.map((b) => b.id);
                                  const esIgual =
                                    ids.length === ejemploActual.ordenCorrecto.length &&
                                    ids.every((val, index) => val === ejemploActual.ordenCorrecto[index]);

                                  if (esIgual) {
                                    setBloquesAprobadosPorEjemplo({
                                      ...bloquesAprobadosPorEjemplo,
                                      [ejemploActual.id]: true
                                    });
                                    const otorgo = registrarCompletadoEjemploSiAplica(
                                      ejemploActual,
                                      preguntaActualAprobada,
                                      true
                                    );
                                    setMensajeValidacionBloques(
                                      otorgo || yaCompletadoTotal
                                        ? `✓ ¡Orden de bloques correcto (+${puntosDeEsteEjemplo} pts completados en este ejemplo)!`
                                        : '✓ ¡Orden de bloques correcto! Completa también la pregunta superior para acreditar los puntos del ejemplo.'
                                    );
                                  } else {
                                    setMensajeValidacionBloques(
                                      '⚠️ El orden de los bloques aún no es exacto o incluiste un bloque distractor. Haz clic en una línea para quitarla o reinicia.'
                                    );
                                  }
                                }}
                                style={{
                                  backgroundColor: '#5146e5',
                                  color: '#ffffff',
                                  border: 'none',
                                  borderRadius: '8px',
                                  padding: '8px 16px',
                                  fontSize: '12.5px',
                                  fontWeight: 600,
                                  cursor: 'pointer'
                                }}
                              >
                                Validar orden de bloques
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setBloquesSeleccionados([]);
                                  setMensajeValidacionBloques(null);
                                }}
                                style={{
                                  backgroundColor: 'var(--nx-surface)',
                                  color: 'var(--nx-ink)',
                                  border: '1px solid var(--nx-border)',
                                  borderRadius: '8px',
                                  padding: '8px 14px',
                                  fontSize: '12.5px',
                                  fontWeight: 600,
                                  cursor: 'pointer'
                                }}
                              >
                                Reiniciar bloques
                              </button>
                            </div>

                            {mensajeValidacionBloques && (
                              <div
                                style={{
                                  marginTop: '10px',
                                  padding: '10px 12px',
                                  borderRadius: '8px',
                                  backgroundColor: mensajeValidacionBloques.startsWith('✓') ? '#eaf5c8' : '#fef3c7',
                                  color: mensajeValidacionBloques.startsWith('✓') ? '#233511' : '#92400e',
                                  fontSize: '12.5px',
                                  fontWeight: 600
                                }}
                              >
                                {mensajeValidacionBloques}
                              </div>
                            )}
                          </div>
                        )}

                        {/* TABLA DE CORRIDA EN FRÍO (SI EL DOCENTE LA INCLUYÓ) */}
                        {usaCorrida && Array.isArray(ejemploActual.corridaEnFrio) && ejemploActual.corridaEnFrio.length > 0 && (
                          <div
                            style={{
                              backgroundColor: 'var(--nx-surface-subtle)',
                              border: '1px solid var(--nx-divider)',
                              borderRadius: '12px',
                              padding: '16px 18px'
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: '8px',
                                marginBottom: '10px'
                              }}
                            >
                              <p style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--nx-ink)', margin: 0 }}>
                                📊 Corrida en frío paso a paso
                              </p>
                              <div style={{ display: 'flex', gap: '6px' }}>
                                <button
                                  type="button"
                                  disabled={pasoCorridaActual === 0}
                                  onClick={() => setPasoCorridaActual((p) => Math.max(0, p - 1))}
                                  style={{
                                    backgroundColor: '#201b55',
                                    color: '#ffffff',
                                    border: 'none',
                                    borderRadius: '7px',
                                    padding: '5px 11px',
                                    fontSize: '11.5px',
                                    fontWeight: 600,
                                    cursor: pasoCorridaActual === 0 ? 'not-allowed' : 'pointer',
                                    opacity: pasoCorridaActual === 0 ? 0.5 : 1
                                  }}
                                >
                                  ← Anterior
                                </button>
                                <button
                                  type="button"
                                  disabled={pasoCorridaActual >= ejemploActual.corridaEnFrio.length - 1}
                                  onClick={() =>
                                    setPasoCorridaActual((p) => Math.min(ejemploActual.corridaEnFrio.length - 1, p + 1))
                                  }
                                  style={{
                                    backgroundColor: '#5146e5',
                                    color: '#ffffff',
                                    border: 'none',
                                    borderRadius: '7px',
                                    padding: '5px 11px',
                                    fontSize: '11.5px',
                                    fontWeight: 600,
                                    cursor: pasoCorridaActual >= ejemploActual.corridaEnFrio.length - 1 ? 'not-allowed' : 'pointer',
                                    opacity: pasoCorridaActual >= ejemploActual.corridaEnFrio.length - 1 ? 0.5 : 1
                                  }}
                                >
                                  Siguiente →
                                </button>
                              </div>
                            </div>

                            <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                              <table className="nexo-corrida-table" style={{ width: '100%', minWidth: '460px', borderCollapse: 'collapse', fontSize: '12.5px' }}>
                                <thead>
                                  <tr style={{ backgroundColor: '#201b55', color: '#ffffff' }}>
                                    <th style={{ padding: '8px 10px', textAlign: 'left', color: '#ffffff' }}>Paso</th>
                                    <th style={{ padding: '8px 10px', textAlign: 'left', color: '#ffffff' }}>Entrada</th>
                                    <th style={{ padding: '8px 10px', textAlign: 'left', color: '#ffffff' }}>Estado en memoria</th>
                                    <th style={{ padding: '8px 10px', textAlign: 'left', color: '#ffffff' }}>Resultado</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {ejemploActual.corridaEnFrio.map((fila: any, idx: number) => (
                                    <tr
                                      key={fila.paso}
                                      style={{
                                        backgroundColor: idx === pasoCorridaActual ? '#5146e5' : '#151332',
                                        color: '#ffffff',
                                        fontWeight: idx === pasoCorridaActual ? 700 : 500,
                                        borderBottom: '1px solid #2c2753'
                                      }}
                                    >
                                      <td style={{ padding: '8px 10px' }}>#{fila.paso}</td>
                                      <td style={{ padding: '8px 10px' }}>{fila.entrada}</td>
                                      <td style={{ padding: '8px 10px' }}>{fila.estado}</td>
                                      <td style={{ padding: '8px 10px' }}>{fila.salida}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* ==============================================================
                  APARTADO 3: QUESTS (GESTIONADAS POR EL PROFESOR · PUNTOS Y RANKING)
                  ============================================================== */}
              {seccionActiva === 'quests' && (
                <div id="tour-seccion-quests" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  <div
                    className="codethics-banner-modulo nexo-banner-pad"
                    style={{
                      padding: '22px 26px',
                      color: '#ffffff',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '14px'
                    }}
                  >
                    <div>
                      <span
                        style={{
                          backgroundColor: '#eaf5c8',
                          color: '#233511',
                          fontSize: '10px',
                          fontWeight: 700,
                          padding: '4px 10px',
                          borderRadius: '999px'
                        }}
                      >
                        PEQUEÑOS RETOS · GRANDES LOGROS
                      </span>
                      <h2 style={{ fontSize: '21px', fontWeight: 700, color: '#ffffff', margin: '8px 0 4px 0' }}>
                        Quests de Programación III ({questsActivas.length} disponibles)
                      </h2>
                      <p style={{ color: '#cbc8e8', fontSize: '13px', margin: 0 }}>
                        Retos prácticos asignados por tu profesor. Selecciona tu respuesta y confirma con «RESPONDER» para sumar puntos.
                      </p>
                    </div>

                    {esDocenteOAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          if (mostrarFormQuestDocente && !idQuestEditando) setMostrarFormQuestDocente(false);
                          else abrirNuevoFormularioQuestDocente();
                        }}
                        style={{
                          backgroundColor: '#caef76',
                          color: '#233511',
                          border: 'none',
                          borderRadius: '9px',
                          padding: '10px 16px',
                          fontSize: '12.5px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        {mostrarFormQuestDocente && !idQuestEditando ? 'Cerrar formulario' : '+ Crear nueva quest'}
                      </button>
                    )}
                  </div>

                  {avisoEstadoQuestBD.texto && (
                    <div
                      style={{
                        backgroundColor: avisoEstadoQuestBD.tipo === 'error' ? '#fef2f2' : '#eaf5c8',
                        color: avisoEstadoQuestBD.tipo === 'error' ? '#991b1b' : '#233511',
                        border: `1px solid ${avisoEstadoQuestBD.tipo === 'error' ? '#fecaca' : '#c5df85'}`,
                        borderRadius: '10px',
                        padding: '10px 14px',
                        fontSize: '12.5px',
                        fontWeight: 600,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '10px'
                      }}
                    >
                      <span>{avisoEstadoQuestBD.texto}</span>
                      <button
                        type="button"
                        onClick={() => setAvisoEstadoQuestBD({ tipo: '', texto: '' })}
                        style={{ background: 'transparent', border: 'none', fontWeight: 700, cursor: 'pointer', color: 'inherit' }}
                      >
                        ✕
                      </button>
                    </div>
                  )}

                  {/* Formulario Docente para Crear / Editar Quest */}
                  {esDocenteOAdmin && mostrarFormQuestDocente && (
                    <form onSubmit={guardarQuestDocente} className="nexo-card" style={{ padding: '22px 24px', border: '1.5px solid #5146e5' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                        <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: 'var(--nx-ink)' }}>
                          {idQuestEditando ? '✏️ Editar Quest' : '➕ Publicar Nueva Quest para la Sección'}
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            setMostrarFormQuestDocente(false);
                            setIdQuestEditando(null);
                          }}
                          style={{
                            background: 'transparent',
                            border: '1px solid var(--nx-border)',
                            borderRadius: '8px',
                            padding: '5px 12px',
                            fontSize: '12px',
                            cursor: 'pointer',
                            color: 'var(--nx-muted)'
                          }}
                        >
                          Cancelar
                        </button>
                      </div>

                      <div className="nexo-grid-3" style={{ gap: '12px', marginBottom: '10px' }}>
                        <div className="nexo-col-span-2">
                          <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Título de la Quest</label>
                          <input
                            className="input is-small"
                            type="text"
                            value={formQuest.titulo}
                            onChange={(e) => setFormQuest({ ...formQuest, titulo: e.target.value })}
                            placeholder="Ej. Validación de formularios con GlobalKey<FormState>"
                            required
                          />
                        </div>
                        <div>
                          <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Puntos a otorgar</label>
                          <input
                            className="input is-small"
                            type="number"
                            min={10}
                            step={10}
                            value={formQuest.puntos}
                            onChange={(e) => setFormQuest({ ...formQuest, puntos: Number(e.target.value) || 150 })}
                            required
                          />
                        </div>
                      </div>

                      <div className="nexo-grid-2" style={{ gap: '12px', marginBottom: '10px' }}>
                        <div>
                          <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Categoría y nivel</label>
                          <input
                            className="input is-small"
                            type="text"
                            value={formQuest.nivel}
                            onChange={(e) => setFormQuest({ ...formQuest, nivel: e.target.value })}
                            placeholder="Ej. Básico · Formularios en Flutter"
                            required
                          />
                        </div>
                        <div>
                          <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Pista pedagógica</label>
                          <input
                            className="input is-small"
                            type="text"
                            value={formQuest.pista}
                            onChange={(e) => setFormQuest({ ...formQuest, pista: e.target.value })}
                            placeholder="Pista opcional que el estudiante puede desplegar..."
                          />
                        </div>
                      </div>

                      <div style={{ marginBottom: '10px' }}>
                        <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Contexto / Escenario</label>
                        <textarea
                          className="textarea is-small"
                          rows={2}
                          value={formQuest.escenario}
                          onChange={(e) => setFormQuest({ ...formQuest, escenario: e.target.value })}
                          placeholder="Describe el escenario técnico que el estudiante debe resolver..."
                          required
                        />
                      </div>

                      <div style={{ marginBottom: '10px' }}>
                        <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Fragmento de código a inspeccionar</label>
                        <textarea
                          rows={3}
                          value={formQuest.codigoInspeccion}
                          onChange={(e) => setFormQuest({ ...formQuest, codigoInspeccion: e.target.value })}
                          className="codethics-code-block"
                          style={{ width: '100%', fontSize: '12px', padding: '8px' }}
                          placeholder="// Código Dart / Flutter / SQL de referencia..."
                        />
                      </div>

                      <div style={{ marginBottom: '10px' }}>
                        <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Pregunta del reto</label>
                        <input
                          className="input is-small"
                          type="text"
                          value={formQuest.pregunta}
                          onChange={(e) => setFormQuest({ ...formQuest, pregunta: e.target.value })}
                          placeholder="¿Cuál es la implementación correcta...?"
                          required
                        />
                      </div>

                      <div style={{ backgroundColor: 'var(--nx-surface-subtle)', padding: '14px', borderRadius: '10px', marginBottom: '12px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                          <span style={{ fontSize: '12px', fontWeight: 700, color: '#5146e5' }}>Opciones de respuesta (se guardan en compaprende_quests)</span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontSize: '12px', fontWeight: 600 }}>Respuesta correcta:</span>
                            <select
                              className="input is-small"
                              style={{ width: '118px' }}
                              value={formQuest.idCorrecta}
                              onChange={(e) => setFormQuest({ ...formQuest, idCorrecta: e.target.value })}
                            >
                              <option value="a">Opción A</option>
                              <option value="b">Opción B</option>
                              {formQuest.opcionC.trim() && <option value="c">Opción C</option>}
                              {formQuest.opcionD.trim() && <option value="d">Opción D</option>}
                            </select>
                          </div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <input
                            className="input is-small"
                            type="text"
                            value={formQuest.opcionA}
                            onChange={(e) => setFormQuest({ ...formQuest, opcionA: e.target.value })}
                            placeholder="Texto de la Opción A (obligatoria)"
                            required
                          />
                          <input
                            className="input is-small"
                            type="text"
                            value={formQuest.opcionB}
                            onChange={(e) => setFormQuest({ ...formQuest, opcionB: e.target.value })}
                            placeholder="Texto de la Opción B (obligatoria)"
                            required
                          />
                          <input
                            className="input is-small"
                            type="text"
                            value={formQuest.opcionC}
                            onChange={(e) => setFormQuest({ ...formQuest, opcionC: e.target.value })}
                            placeholder="Texto de la Opción C (opcional)"
                          />
                          <input
                            className="input is-small"
                            type="text"
                            value={formQuest.opcionD}
                            onChange={(e) => setFormQuest({ ...formQuest, opcionD: e.target.value })}
                            placeholder="Texto de la Opción D (opcional)"
                          />
                        </div>
                      </div>

                      <div style={{ marginBottom: '14px' }}>
                        <label style={{ fontSize: '12px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>Explicación al confirmar respuesta</label>
                        <input
                          className="input is-small"
                          type="text"
                          value={formQuest.explicacion}
                          onChange={(e) => setFormQuest({ ...formQuest, explicacion: e.target.value })}
                          placeholder="Breve retroalimentación formativa..."
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={guardandoQuestDocente}
                        style={{
                          backgroundColor: '#5146e5',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '9px',
                          padding: '10px 18px',
                          fontSize: '13px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        {guardandoQuestDocente ? 'Guardando quest...' : idQuestEditando ? 'Guardar cambios de la quest' : 'Publicar quest para todos los estudiantes'}
                      </button>
                    </form>
                  )}

                  {/* Cuadrícula de Quests */}
                  <div className="nexo-grid-2">
                    {questsActivas.map((q) => {
                      const elegidaConfirmada = respuestasQuests[q.id];
                      const yaRespondida = Boolean(elegidaConfirmada);
                      const opElegida = q.opciones?.find((o: any) => o.id === elegidaConfirmada);
                      const elegidaBorrador = seleccionBorradorQuests[q.id] || null;

                      return (
                        <div key={q.id} className="nexo-card nexo-section-pad" style={{ position: 'relative', padding: '22px' }}>
                          <BotonGlosarioSintaxis
                            texto={[q.nivel, q.titulo, q.codigoInspeccion, q.pregunta].join(' ')}
                          />

                          <div
                            style={{
                              display: 'flex',
                              flexWrap: 'wrap',
                              alignItems: 'center',
                              gap: '8px',
                              paddingRight: '34px',
                              marginBottom: '10px'
                            }}
                          >
                            <span
                              style={{
                                backgroundColor: '#eaf5c8',
                                color: '#465f23',
                                fontSize: '11px',
                                fontWeight: 700,
                                padding: '4px 10px',
                                borderRadius: '6px',
                                flexShrink: 0
                              }}
                            >
                              +{q.puntos} pts
                            </span>
                            <span
                              style={{
                                backgroundColor: '#f0eeff',
                                color: '#5146e5',
                                fontSize: '11px',
                                fontWeight: 600,
                                padding: '4px 10px',
                                borderRadius: '6px'
                              }}
                            >
                              {q.nivel}
                            </span>

                            {esDocenteOAdmin && (
                              <div style={{ marginLeft: 'auto', display: 'inline-flex', gap: '6px' }}>
                                <button
                                  type="button"
                                  onClick={() => iniciarEdicionQuestDocente(q)}
                                  style={{
                                    backgroundColor: 'var(--nx-surface-pill)',
                                    color: 'var(--nx-ink)',
                                    border: 'none',
                                    borderRadius: '6px',
                                    padding: '3px 8px',
                                    fontSize: '11px',
                                    fontWeight: 600,
                                    cursor: 'pointer'
                                  }}
                                >
                                  ✏️ Editar
                                </button>
                                {idQuestConfirmarEliminar === q.id ? (
                                  <button
                                    type="button"
                                    onClick={() => eliminarQuestDocente(q.id)}
                                    style={{
                                      backgroundColor: '#dc2626',
                                      color: '#ffffff',
                                      border: 'none',
                                      borderRadius: '6px',
                                      padding: '3px 8px',
                                      fontSize: '11px',
                                      fontWeight: 600,
                                      cursor: 'pointer'
                                    }}
                                  >
                                    Confirmar
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setIdQuestConfirmarEliminar(q.id)}
                                    style={{
                                      backgroundColor: '#fee2e2',
                                      color: '#991b1b',
                                      border: 'none',
                                      borderRadius: '6px',
                                      padding: '3px 8px',
                                      fontSize: '11px',
                                      fontWeight: 600,
                                      cursor: 'pointer'
                                    }}
                                  >
                                    🗑️
                                  </button>
                                )}
                              </div>
                            )}
                          </div>

                          <h3 style={{ fontSize: '17px', fontWeight: 700, color: 'var(--nx-ink)', margin: '0 0 8px 0', lineHeight: 1.35 }}>
                            {q.titulo}
                          </h3>
                          <p style={{ fontSize: '12.5px', color: 'var(--nx-muted)', margin: '0 0 10px 0', lineHeight: 1.5 }}>
                            {q.escenario}
                          </p>

                          {q.codigoInspeccion && (
                            <pre
                              className="codethics-code-block"
                              style={{ padding: '10px 12px', fontSize: '12px', overflowX: 'auto', marginBottom: '10px' }}
                            >
                              {q.codigoInspeccion}
                            </pre>
                          )}

                          {q.pista && (
                            <div style={{ marginBottom: '10px' }}>
                              <button
                                type="button"
                                onClick={() => setPistasAbiertas({ ...pistasAbiertas, [q.id]: !pistasAbiertas[q.id] })}
                                style={{
                                  background: 'transparent',
                                  border: 'none',
                                  padding: 0,
                                  color: 'var(--nx-accent)',
                                  fontSize: '12px',
                                  fontWeight: 600,
                                  cursor: 'pointer'
                                }}
                              >
                                💡 {pistasAbiertas[q.id] ? 'Ocultar pista' : 'Ver pista pedagógica'}
                              </button>
                              {pistasAbiertas[q.id] && (
                                <div
                                  style={{
                                    marginTop: '6px',
                                    backgroundColor: 'var(--nx-surface-subtle)',
                                    borderLeft: '3px solid #5146e5',
                                    padding: '8px 10px',
                                    borderRadius: '6px',
                                    fontSize: '12px',
                                    color: 'var(--nx-ink)'
                                  }}
                                >
                                  {q.pista}
                                </div>
                              )}
                            </div>
                          )}

                          <p style={{ fontWeight: 600, fontSize: '13px', color: 'var(--nx-ink)', margin: '0 0 8px 0' }}>
                            {q.pregunta}
                          </p>

                          <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                            {q.opciones.map((op: any) => {
                              const marcada = !yaRespondida && elegidaBorrador === op.id;
                              const enviada = yaRespondida && elegidaConfirmada === op.id;
                              let bg = 'var(--nx-surface-subtle)';
                              let color = 'var(--nx-ink)';
                              let border = '1px solid var(--nx-border)';
                              if (marcada) {
                                bg = '#f0eeff';
                                color = '#5146e5';
                                border = '2px solid #5146e5';
                              } else if (enviada) {
                                bg = op.correcta ? '#eaf5c8' : '#fee2e2';
                                color = op.correcta ? '#233511' : '#991b1b';
                                border = op.correcta ? '2px solid #465f23' : '2px solid #dc2626';
                              } else if (yaRespondida && op.correcta) {
                                border = '1.5px solid #465f23';
                              }

                              return (
                                <button
                                  key={op.id}
                                  type="button"
                                  disabled={yaRespondida}
                                  className="codethics-option-btn"
                                  onClick={() => {
                                    if (!yaRespondida) {
                                      setSeleccionBorradorQuests({ ...seleccionBorradorQuests, [q.id]: op.id });
                                    }
                                  }}
                                  style={{
                                    textAlign: 'left',
                                    padding: '9px 12px',
                                    borderRadius: '9px',
                                    border,
                                    backgroundColor: bg,
                                    color,
                                    fontWeight: 600,
                                    fontSize: '12.5px',
                                    cursor: yaRespondida ? 'default' : 'pointer'
                                  }}
                                >
                                  {op.id.toUpperCase()}) {op.texto}
                                </button>
                              );
                            })}
                          </div>

                          {!yaRespondida ? (
                            <div
                              style={{
                                marginTop: '12px',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: '8px',
                                flexWrap: 'wrap'
                              }}
                            >
                              <span style={{ fontSize: '11.5px', color: 'var(--nx-muted)' }}>
                                {elegidaBorrador
                                  ? `Opción ${elegidaBorrador.toUpperCase()} seleccionada`
                                  : 'Elige una opción y pulsa RESPONDER'}
                              </span>
                              <button
                                type="button"
                                disabled={!elegidaBorrador}
                                onClick={() => {
                                  if (!elegidaBorrador || respuestasQuests[q.id]) return;
                                  const opcionConfirmada = q.opciones.find((o: any) => o.id === elegidaBorrador);
                                  if (!opcionConfirmada) return;
                                  const puntosGanados = Number(q.puntos) || 150;
                                  const nuevosPuntosQ = opcionConfirmada.correcta
                                    ? puntosHistoricosQuests + puntosGanados
                                    : puntosHistoricosQuests;
                                  const nuevasRespuestasQ = { ...respuestasQuests, [q.id]: opcionConfirmada.id };
                                  setPuntosHistoricosQuests(nuevosPuntosQ);
                                  setRespuestasQuests(nuevasRespuestasQ);

                                  const cantCorrectas = Object.entries(nuevasRespuestasQ).filter(([idQ, resp]) => {
                                    const itemQ = questsActivas.find((item) => item.id === idQ);
                                    const opQ = itemQ?.opciones?.find((o: any) => o.id === resp);
                                    return Boolean(opQ?.correcta);
                                  }).length;
                                  const totalPuntos = nuevosPuntosQ + calcularPuntosEjemplosMap(ejemplosResueltosIds);
                                  const nuevosAportes = `${cantCorrectas} Quests + ${Object.keys(ejemplosResueltosIds).length} Ejemplos`;
                                  guardarProgresoUsuarioEnSupabase(
                                    totalPuntos,
                                    nuevosAportes,
                                    nuevasRespuestasQ,
                                    ejemplosResueltosIds
                                  );
                                }}
                                style={{
                                  backgroundColor: elegidaBorrador ? '#5146e5' : '#a5a8be',
                                  color: '#ffffff',
                                  border: 'none',
                                  borderRadius: '8px',
                                  padding: '8px 18px',
                                  fontSize: '12px',
                                  fontWeight: 600,
                                  cursor: elegidaBorrador ? 'pointer' : 'not-allowed'
                                }}
                              >
                                RESPONDER
                              </button>
                            </div>
                          ) : (
                            opElegida && (
                              <div
                                style={{
                                  marginTop: '10px',
                                  padding: '10px 12px',
                                  borderRadius: '8px',
                                  backgroundColor: opElegida.correcta ? '#eaf5c8' : '#fef3c7',
                                  color: opElegida.correcta ? '#233511' : '#92400e',
                                  fontSize: '12px',
                                  fontWeight: 600
                                }}
                              >
                                {opElegida.correcta ? `✓ ${q.explicacion}` : `⚠️ Respuesta incorrecta. ${q.explicacion}`}
                              </div>
                            )
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ==============================================================
                  APARTADO 4: FORO ESTUDIANTIL
                  ============================================================== */}
              {seccionActiva === 'foro' && (
                <div id="tour-seccion-foro" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  <div
                    className="codethics-banner-modulo nexo-banner-pad"
                    style={{
                      padding: '20px 24px',
                      color: '#ffffff',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '12px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => setSidebarForoAbierta(!sidebarForoAbierta)}
                        style={{
                          backgroundColor: '#38316e',
                          color: '#d9d6ff',
                          border: '1px solid #4b4478',
                          borderRadius: '8px',
                          padding: '7px 12px',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        {sidebarForoAbierta ? '◀ Ocultar temáticas' : '▶ Mostrar temáticas'}
                      </button>
                      <div>
                        <h2 style={{ fontSize: '20px', fontWeight: 700, color: '#ffffff', margin: 0 }}>
                          Foro Estudiantil · La duda de uno, el avance de todos
                        </h2>
                        <p style={{ fontSize: '12.5px', color: '#cbc8e8', margin: '2px 0 0 0' }}>
                          {tematicasForo.length} salas temáticas activas sincronizadas en tiempo real.
                        </p>
                      </div>
                    </div>

                    {esDocenteOAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setSidebarForoAbierta(true);
                          if (mostrarFormTematica) cancelarFormularioTematicaForo();
                          else setMostrarFormTematica(true);
                        }}
                        style={{
                          backgroundColor: '#caef76',
                          color: '#233511',
                          border: 'none',
                          borderRadius: '9px',
                          padding: '8px 14px',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        {mostrarFormTematica ? 'Cerrar formulario' : '+ Nueva temática'}
                      </button>
                    )}
                  </div>

                  <div className="nexo-foro-layout" style={{ display: 'flex', gap: '18px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                    {sidebarForoAbierta && (
                      <aside className="nexo-card nexo-foro-sidebar" style={{ width: '300px', flexShrink: 0, padding: '16px' }}>
                        <p style={{ fontSize: '11px', fontWeight: 700, color: 'var(--nx-muted)', letterSpacing: '0.4px', margin: '0 0 10px 0' }}>
                          TEMÁTICAS DE DISCUSIÓN
                        </p>

                        {esDocenteOAdmin && mostrarFormTematica && (
                          <form
                            onSubmit={crearTematicaForoDocente}
                            style={{
                              backgroundColor: 'var(--nx-surface-subtle)',
                              border: '1px solid var(--nx-border)',
                              borderRadius: '10px',
                              padding: '12px',
                              marginBottom: '12px'
                            }}
                          >
                            <input
                              className="input is-small"
                              type="text"
                              value={tituloNuevaTematica}
                              onChange={(e) => setTituloNuevaTematica(e.target.value)}
                              placeholder="Título de la temática..."
                              style={{ marginBottom: '6px' }}
                              required
                            />
                            <textarea
                              className="textarea is-small"
                              rows={2}
                              value={descNuevaTematica}
                              onChange={(e) => setDescNuevaTematica(e.target.value)}
                              placeholder="Descripción breve..."
                              style={{ marginBottom: '8px' }}
                            />
                            <button
                              type="submit"
                              disabled={guardandoTematica}
                              style={{
                                width: '100%',
                                backgroundColor: '#5146e5',
                                color: '#ffffff',
                                border: 'none',
                                borderRadius: '7px',
                                padding: '6px',
                                fontSize: '12px',
                                fontWeight: 600,
                                cursor: 'pointer'
                              }}
                            >
                              {idTematicaEditando ? 'Guardar cambios' : 'Publicar temática'}
                            </button>
                          </form>
                        )}

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          {tematicasForo.map((t) => {
                            const activa = tematicaForoActiva === t.id;
                            const esPersonalizada = Number(t.orden) > 4;
                            return (
                              <div
                                key={t.id}
                                style={{
                                  borderRadius: '10px',
                                  border: activa ? '1.5px solid #5146e5' : '1px solid var(--nx-divider)',
                                  backgroundColor: activa ? '#f0eeff' : 'var(--nx-surface-subtle)',
                                  padding: '10px 12px'
                                }}
                              >
                                <button
                                  type="button"
                                  onClick={() => setTematicaForoActiva(t.id)}
                                  style={{
                                    width: '100%',
                                    textAlign: 'left',
                                    border: 'none',
                                    background: 'transparent',
                                    padding: 0,
                                    cursor: 'pointer',
                                    color: activa ? '#5146e5' : 'var(--nx-ink)'
                                  }}
                                >
                                  <div style={{ fontWeight: 700, fontSize: '13px' }}>
                                    {t.numero}. {t.titulo}
                                  </div>
                                  <div style={{ fontSize: '11.5px', color: 'var(--nx-muted)', marginTop: '3px' }}>
                                    {t.descripcion}
                                  </div>
                                </button>

                                {esDocenteOAdmin && (
                                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px', marginTop: '8px' }}>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setIdTematicaEditando(t.id);
                                        setTituloNuevaTematica(t.titulo || '');
                                        setDescNuevaTematica(t.descripcion || '');
                                        setMostrarFormTematica(true);
                                      }}
                                      style={{
                                        backgroundColor: '#ffffff',
                                        color: '#5146e5',
                                        border: '1px solid #d9d6ff',
                                        borderRadius: '6px',
                                        padding: '2px 8px',
                                        fontSize: '11px',
                                        fontWeight: 600,
                                        cursor: 'pointer'
                                      }}
                                    >
                                      Editar
                                    </button>
                                    {(esPersonalizada || esAdmin) &&
                                      (idTematicaConfirmarQuitar === t.id ? (
                                        <button
                                          type="button"
                                          onClick={() => eliminarTematicaForoDocente(t.id)}
                                          style={{
                                            backgroundColor: '#dc2626',
                                            color: '#ffffff',
                                            border: 'none',
                                            borderRadius: '6px',
                                            padding: '2px 8px',
                                            fontSize: '11px',
                                            fontWeight: 600,
                                            cursor: 'pointer'
                                          }}
                                        >
                                          Confirmar
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => setIdTematicaConfirmarQuitar(t.id)}
                                          style={{
                                            backgroundColor: '#fee2e2',
                                            color: '#991b1b',
                                            border: 'none',
                                            borderRadius: '6px',
                                            padding: '2px 8px',
                                            fontSize: '11px',
                                            fontWeight: 600,
                                            cursor: 'pointer'
                                          }}
                                        >
                                          Quitar
                                        </button>
                                      ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </aside>
                    )}

                    {/* Sala de conversación */}
                    <div className="nexo-card nexo-foro-main nexo-section-pad" style={{ flex: 1, minWidth: '280px', padding: '20px' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px' }}>
                        {(mensajesForo[tematicaForoActiva] || []).length === 0 && (
                          <div
                            style={{
                              backgroundColor: 'var(--nx-surface-subtle)',
                              border: '1px dashed var(--nx-border)',
                              borderRadius: '10px',
                              padding: '18px',
                              textAlign: 'center',
                              color: 'var(--nx-muted)',
                              fontSize: '13px'
                            }}
                          >
                            Aún no hay mensajes en esta temática. ¡Inicia la conversación abajo!
                          </div>
                        )}

                        {(mensajesForo[tematicaForoActiva] || []).map((msg) => (
                          <div
                            key={msg.id}
                            style={{
                              backgroundColor: msg.esPropio ? '#f6f5ff' : 'var(--nx-surface-subtle)',
                              border: msg.esPropio ? '1px solid #d9d6ff' : '1px solid var(--nx-divider)',
                              borderRadius: '12px',
                              padding: '14px 16px'
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                fontSize: '11.5px',
                                color: 'var(--nx-muted)',
                                marginBottom: '6px'
                              }}
                            >
                              <span>
                                <strong style={{ color: 'var(--nx-ink)' }}>{msg.autor}</strong> · {msg.rol}
                              </span>
                              <span>{msg.hora}</span>
                            </div>

                            <p style={{ fontSize: '13.5px', color: 'var(--nx-ink)', margin: '0 0 8px 0', lineHeight: 1.5 }}>
                              {msg.mensaje}
                            </p>

                            {msg.codigo && (
                              <pre
                                className="codethics-code-block"
                                style={{ padding: '10px 12px', fontSize: '12px', overflowX: 'auto', margin: '0 0 8px 0' }}
                              >
                                {msg.codigo}
                              </pre>
                            )}

                            {msg.notaAdministrada && (
                              <div
                                style={{
                                  backgroundColor: '#eaf5c8',
                                  color: '#233511',
                                  borderRadius: '7px',
                                  padding: '6px 10px',
                                  fontSize: '12px',
                                  fontWeight: 600,
                                  marginBottom: '8px'
                                }}
                              >
                                📌 Nota colaborativa: {msg.notaAdministrada}
                              </div>
                            )}

                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                onClick={() => {
                                  setIdComentarioRespondiendo(idComentarioRespondiendo === msg.id ? null : msg.id);
                                  setTextoRespuesta('');
                                  setCodigoRespuesta('');
                                  setMostrarCodigoRespuesta(false);
                                }}
                                style={{
                                  backgroundColor: '#f0eeff',
                                  color: '#5146e5',
                                  border: 'none',
                                  borderRadius: '7px',
                                  padding: '5px 10px',
                                  fontSize: '11.5px',
                                  fontWeight: 600,
                                  cursor: 'pointer'
                                }}
                              >
                                Responder ({msg.respuestas?.length || 0})
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setIdComentarioAdministrando(idComentarioAdministrando === msg.id ? null : msg.id);
                                  setTextoAdministrarNota(msg.notaAdministrada || '');
                                }}
                                style={{
                                  backgroundColor: 'var(--nx-surface)',
                                  color: 'var(--nx-muted)',
                                  border: '1px solid var(--nx-border)',
                                  borderRadius: '7px',
                                  padding: '5px 10px',
                                  fontSize: '11.5px',
                                  fontWeight: 600,
                                  cursor: 'pointer'
                                }}
                              >
                                Nota verificada
                              </button>
                            </div>

                            {idComentarioAdministrando === msg.id && (
                              <div style={{ marginTop: '10px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                <input
                                  className="input is-small"
                                  type="text"
                                  value={textoAdministrarNota}
                                  onChange={(e) => setTextoAdministrarNota(e.target.value)}
                                  placeholder="Agrega una nota técnica destacada..."
                                />
                                <button
                                  type="button"
                                  onClick={() => guardarNotaAdministrada(msg.id)}
                                  style={{
                                    backgroundColor: '#5146e5',
                                    color: '#ffffff',
                                    border: 'none',
                                    borderRadius: '7px',
                                    padding: '0 12px',
                                    fontSize: '12px',
                                    fontWeight: 600,
                                    cursor: 'pointer'
                                  }}
                                >
                                  Guardar
                                </button>
                              </div>
                            )}

                            {idComentarioRespondiendo === msg.id && (
                              <div style={{ marginTop: '10px', backgroundColor: 'var(--nx-surface)', padding: '10px', borderRadius: '8px', border: '1px solid var(--nx-border)' }}>
                                <textarea
                                  className="textarea is-small"
                                  rows={2}
                                  value={textoRespuesta}
                                  onChange={(e) => setTextoRespuesta(e.target.value)}
                                  placeholder="Escribe tu respuesta..."
                                  style={{ marginBottom: '6px' }}
                                />
                                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                                  <button
                                    type="button"
                                    onClick={() => setMostrarCodigoRespuesta(!mostrarCodigoRespuesta)}
                                    style={{
                                      backgroundColor: 'var(--nx-surface-pill)',
                                      color: 'var(--nx-ink)',
                                      border: 'none',
                                      borderRadius: '6px',
                                      padding: '5px 10px',
                                      fontSize: '11.5px',
                                      fontWeight: 600,
                                      cursor: 'pointer'
                                    }}
                                  >
                                    {mostrarCodigoRespuesta ? 'Ocultar código' : '+ Código opcional'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => enviarRespuestaForo(msg.id)}
                                    style={{
                                      backgroundColor: '#5146e5',
                                      color: '#ffffff',
                                      border: 'none',
                                      borderRadius: '6px',
                                      padding: '5px 12px',
                                      fontSize: '11.5px',
                                      fontWeight: 600,
                                      cursor: 'pointer'
                                    }}
                                  >
                                    Publicar respuesta
                                  </button>
                                </div>
                                {mostrarCodigoRespuesta && (
                                  <textarea
                                    rows={3}
                                    value={codigoRespuesta}
                                    onChange={(e) => setCodigoRespuesta(e.target.value)}
                                    className="codethics-code-block"
                                    style={{ width: '100%', fontSize: '12px', padding: '8px', marginTop: '6px' }}
                                    placeholder="// Código de apoyo..."
                                  />
                                )}
                              </div>
                            )}

                            {msg.respuestas?.length > 0 && (
                              <div style={{ marginTop: '10px', paddingLeft: '12px', borderLeft: '2px solid #c6b9ff' }}>
                                {msg.respuestas.map((r: any) => (
                                  <div
                                    key={r.id}
                                    style={{
                                      backgroundColor: 'var(--nx-surface)',
                                      padding: '8px 10px',
                                      borderRadius: '8px',
                                      marginBottom: '6px',
                                      border: '1px solid var(--nx-divider)'
                                    }}
                                  >
                                    <div style={{ fontSize: '11px', fontWeight: 600, color: '#5146e5' }}>
                                      {r.autor} · {r.hora}
                                    </div>
                                    <p style={{ fontSize: '12.5px', margin: '3px 0 0 0', color: 'var(--nx-ink)' }}>{r.texto}</p>
                                    {r.codigo && (
                                      <pre className="codethics-code-block" style={{ padding: '8px', fontSize: '11.5px', marginTop: '6px' }}>
                                        {r.codigo}
                                      </pre>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Barra inferior para enviar mensaje al foro */}
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          publicarMensajeForo(textoChatInferior, mostrarCodigoInferior ? codigoChatInferior : '', () => {
                            setTextoChatInferior('');
                            setCodigoChatInferior('');
                            setMostrarCodigoInferior(false);
                          });
                        }}
                        style={{ borderTop: '1px solid var(--nx-divider)', paddingTop: '14px' }}
                      >
                        <div className="nexo-foro-input-row" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          <input
                            className="input"
                            type="text"
                            value={textoChatInferior}
                            onChange={(e) => setTextoChatInferior(e.target.value)}
                            placeholder="Comparte una duda o aporte con tu comunidad..."
                            style={{ flex: '1 1 200px', minWidth: 0, height: '40px', fontSize: '13px' }}
                          />
                          <button
                            type="button"
                            onClick={() => setMostrarCodigoInferior(!mostrarCodigoInferior)}
                            style={{
                              backgroundColor: 'var(--nx-surface-pill)',
                              color: 'var(--nx-ink)',
                              border: '1px solid var(--nx-border)',
                              borderRadius: '9px',
                              padding: '0 12px',
                              height: '40px',
                              fontSize: '12px',
                              fontWeight: 600,
                              cursor: 'pointer'
                            }}
                          >
                            {mostrarCodigoInferior ? 'Ocultar código' : '+ Código'}
                          </button>
                          <button
                            type="submit"
                            style={{
                              backgroundColor: '#5146e5',
                              color: '#ffffff',
                              border: 'none',
                              borderRadius: '9px',
                              padding: '0 18px',
                              height: '40px',
                              fontSize: '12.5px',
                              fontWeight: 600,
                              cursor: 'pointer'
                            }}
                          >
                            Enviar
                          </button>
                        </div>
                        {mostrarCodigoInferior && (
                          <textarea
                            rows={3}
                            value={codigoChatInferior}
                            onChange={(e) => setCodigoChatInferior(e.target.value)}
                            className="codethics-code-block"
                            style={{ width: '100%', fontSize: '12px', padding: '8px', marginTop: '8px' }}
                            placeholder="// Fragmento de código Dart o SQL..."
                          />
                        )}
                      </form>
                    </div>
                  </div>
                </div>
              )}

              {/* ==============================================================
                  APARTADO 5: BASE DE DATOS COMPLETA (SOLO ADMIN)
                  ============================================================== */}
              {seccionActiva === 'admin_bd' && esAdmin && (
                <div id="seccion-admin-bd">
                  <PanelAdminBaseDatos
                    tema={tema}
                    onSincronizarGlobal={() => {
                      cargarUsuariosDesdeSupabase();
                      cargarQuestsDesdeSupabase();
                      cargarEjemplosDesdeSupabase();
                      cargarAvisosDesdeSupabase();
                      cargarTematicasDesdeSupabase();
                      cargarForoDesdeSupabase(usuarioActivo?.correo || '');
                    }}
                  />
                </div>
              )}
            </div>
          </main>
        </div>

        {/* Pie de página exacto al nodo 2006:300 del Figma */}
        <footer className="nexo-footer-wrap">
          <div
            style={{
              borderTop: '1px solid var(--nx-border)',
              paddingTop: '16px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
              fontSize: '11.5px',
              color: 'var(--nx-muted)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px', flexWrap: 'wrap' }}>
              <strong style={{ fontSize: '17px', fontWeight: 700, color: 'var(--nx-ink)' }}>Codethics</strong>
              <span>Conocimiento que conecta · UNIMAR</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
              <span
                onClick={iniciarTourDriverJS}
                style={{ cursor: 'pointer', fontWeight: 500 }}
              >
                Guía de la comunidad
              </span>
              <span
                onClick={() => setModoNoche(!modoNoche)}
                style={{ cursor: 'pointer', fontWeight: 500 }}
              >
                Accesibilidad ({modoNoche ? 'Modo claro' : 'Modo oscuro'})
              </span>
              <span>
                © Codethics{' '}
                <span onClick={manejarClicEasterEgg2026} style={{ cursor: 'pointer', userSelect: 'none' }}>
                  2026
                </span>
              </span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
