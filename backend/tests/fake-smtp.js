/**
 * Faux serveur SMTP de test : accepte une connexion, répond au dialogue minimal (EHLO, AUTH PLAIN, MAIL, RCPT, DATA, QUIT), garde les
 * messages reçus décodés (sujet, texte, destinataires) et les identifiants présentés. Permet de vérifier un vrai envoi par nodemailer
 * sans réseau. Option `reject` : le serveur refuse le destinataire (550) pour simuler une panne.
 */
const net = require('net');

const qp = (s) => Buffer.from(s.replace(/=\r?\n/g, '').replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))), 'latin1').toString('utf8');
function decodeWord(v) {
  // Entre deux mots encodés contigus, l'espace de repli n'est pas du texte (RFC 2047).
  return v.replace(/(\?=)\s+(=\?UTF-8\?)/gi, '$1$2').replace(/=\?UTF-8\?([QB])\?([^?]*)\?=/gi, (_, enc, data) => (enc.toUpperCase() === 'B' ? Buffer.from(data, 'base64').toString('utf8') : qp(data.replace(/_/g, ' '))));
}
function parse(raw) {
  const [head, ...rest] = raw.split(/\r?\n\r?\n/);
  const headers = {};
  for (const line of head.replace(/\r?\n[ \t]+/g, ' ').split(/\r?\n/)) { const i = line.indexOf(':'); if (i > 0) headers[line.slice(0, i).toLowerCase()] = decodeWord(line.slice(i + 1).trim()); }
  let body = rest.join('\n\n');
  const enc = (headers['content-transfer-encoding'] || '').toLowerCase();
  if (enc === 'quoted-printable') body = qp(body);
  else if (enc === 'base64') body = Buffer.from(body.replace(/\s+/g, ''), 'base64').toString('utf8');
  return { headers, subject: headers.subject, text: body.replace(/\r\n/g, '\n').trim() };
}

function start({ reject = false, requireAuth = false } = {}) {
  const messages = [];
  const logins = [];
  const state = { reject, requireAuth };
  const server = net.createServer((sock) => {
    let data = false;
    let buf = '';
    let from = '';
    let rcpt = [];
    let raw = '';
    const send = (l) => sock.write(`${l}\r\n`);
    send('220 fake ESMTP');
    sock.on('data', (chunk) => {
      buf += chunk.toString('latin1');
      let i;
      while (true) {
        if (data) {
          i = buf.indexOf('\r\n.\r\n');
          if (i < 0) { if (buf.length > 0 && buf.endsWith('\r\n.')) break; return; }
          raw = buf.slice(0, i); buf = buf.slice(i + 5); data = false;
          messages.push({ from, to: rcpt, raw, ...parse(raw) });
          send('250 OK queued'); from = ''; rcpt = []; continue;
        }
        i = buf.indexOf('\r\n');
        if (i < 0) return;
        const line = buf.slice(0, i); buf = buf.slice(i + 2);
        const cmd = line.toUpperCase();
        if (cmd.startsWith('EHLO') || cmd.startsWith('HELO')) { sock.write('250-fake\r\n250-AUTH PLAIN LOGIN\r\n250 8BITMIME\r\n'); }
        else if (cmd.startsWith('AUTH PLAIN')) { const [, user, pass] = Buffer.from(line.split(' ')[2] || '', 'base64').toString('utf8').split('\0'); logins.push({ user, pass }); send('235 OK'); }
        else if (cmd.startsWith('MAIL FROM')) { from = (/<([^>]*)>/.exec(line) || [])[1] || ''; if (state.requireAuth && logins.length === 0) send('530 Authentication required'); else send('250 OK'); }
        else if (cmd.startsWith('RCPT TO')) { if (state.reject) send('550 refused'); else { rcpt.push((/<([^>]*)>/.exec(line) || [])[1]); send('250 OK'); } }
        else if (cmd === 'DATA') { data = true; send('354 go'); }
        else if (cmd === 'QUIT') { send('221 bye'); sock.end(); return; }
        else send('250 OK');
      }
    });
    sock.on('error', () => {});
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({
    port: server.address().port, messages, logins, state, close: () => new Promise((r) => server.close(r)),
  })));
}

module.exports = { start };
