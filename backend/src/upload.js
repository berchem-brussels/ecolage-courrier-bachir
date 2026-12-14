/**
 * Réception d'un fichier en multipart/form-data (champ « file ») par multer 2.x, dans le dossier temporaire du volume de données.
 * Commune aux pièces du courrier entrant (POST /api/pieces) et au document final d'un courrier sortant (POST /api/outgoing/:id/document,
 * version 0.6.3). La session et le jeton anti-CSRF sont contrôlés avant la réception ; le plafond suit le paramètre pieces.max_mb, lu à
 * chaque envoi. Le fichier temporaire ne survit jamais à la réponse : le service le déplace s'il est accepté, sinon il est effacé ici.
 */
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const { fail } = require('./envelope');
const pieces = require('./services/pieces');

function receive(req, res, next) {
  pieces.cleanTmp();
  const { maxBytes, maxMb } = pieces.limits();
  const upload = multer({
    storage: multer.diskStorage({
      destination: (r, f, cb) => { fs.mkdirSync(pieces.TMP_DIR, { recursive: true }); cb(null, pieces.TMP_DIR); },
      filename: (r, f, cb) => cb(null, `up-${crypto.randomBytes(12).toString('hex')}`),
    }),
    limits: { fileSize: maxBytes, files: 1, fields: 5, fieldNameSize: 50, fieldSize: 1024, parts: 7 },
  }).single('file');
  // Effacement du fichier temporaire : seulement un fichier au nom généré, dans le dossier temporaire (pieces.tmpFile, E100).
  const drop = () => { const p = req.file && pieces.tmpFile(req.file.path); if (p && fs.existsSync(p)) fs.rmSync(p, { force: true }); };
  res.on('finish', drop);
  upload(req, res, (err) => {
    if (!err) return next();
    drop();
    if (err.code === 'LIMIT_FILE_SIZE') return fail(res, req, 413, 'FILE_TOO_LARGE', [`max_mb: ${maxMb}`]);
    if (err instanceof multer.MulterError) return fail(res, req, 400, 'VALIDATION', [`${err.field || 'file'}: ${err.code}`]);
    return next(err);
  });
}

module.exports = { receive };
