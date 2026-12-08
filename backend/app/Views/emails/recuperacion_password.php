<!doctype html>
<html lang="es"><body style="margin:0;padding:32px;background:#f7f1df;font-family:Arial,sans-serif;color:#fff7e6;">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center"><table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#090909;border:1px solid #c9a227;border-radius:20px;"><tr><td style="padding:32px;">
<p style="color:#f4d06f;font-size:12px;font-weight:bold;letter-spacing:2px;">BOLETITOS</p>
<h1 style="margin:0;color:#fff7e6;">Restablece tu password</h1>
<p style="color:#fff7e6;line-height:1.6;">Hola <?= esc($usuario['nombre'] ?? 'usuario') ?>, recibimos una solicitud para cambiar la password de tu cuenta.</p>
<p><a href="<?= esc($resetUrl) ?>" style="display:inline-block;background:#c9a227;color:#050505;text-decoration:none;padding:14px 22px;border-radius:12px;font-weight:bold;">Restablecer password</a></p>
<p style="color:#cbb98b;line-height:1.6;">El enlace expira el <?= esc($expiracion) ?>. Si no solicitaste este cambio, ignora este correo.</p>
<p style="color:#f4d06f;word-break:break-all;line-height:1.5;"><?= esc($resetUrl) ?></p>
</td></tr></table></td></tr></table></body></html>
