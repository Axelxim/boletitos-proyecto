<?php

namespace App\Services;

use App\Models\TokenRecuperacionModel;
use Config\Services;
use Throwable;

class RecuperacionPasswordService
{
    private const TOKEN_TYPE = 'recuperacion_password';
    private const TOKEN_EXPIRATION_HOURS = 1;

    public function __construct(
        private readonly TokenRecuperacionModel $tokenModel = new TokenRecuperacionModel(),
        private readonly UsuarioService $usuarioService = new UsuarioService(),
        private readonly BitacoraService $bitacoraService = new BitacoraService()
    ) {
    }

    public function solicitar(string $correo): array
    {
        $respuesta = [
            'success' => true,
            'message' => 'Si la cuenta existe, enviaremos un enlace para restablecer tu password.',
            'status'  => 200,
        ];
        $usuario = $this->usuarioService->obtenerPorCorreo(strtolower(sanitize_simple_string($correo)));

        if ($usuario === null) {
            return $respuesta;
        }

        $this->tokenModel
            ->where('usuario_id', (int) $usuario['id'])
            ->where('tipo', self::TOKEN_TYPE)
            ->where('usado', 0)
            ->set(['usado' => 1])
            ->update();

        $token = bin2hex(random_bytes(32));
        $expiracion = date('Y-m-d H:i:s', strtotime('+' . self::TOKEN_EXPIRATION_HOURS . ' hours'));
        $inserted = $this->tokenModel->insert([
            'usuario_id' => $usuario['id'],
            'token'      => hash('sha256', $token),
            'tipo'       => self::TOKEN_TYPE,
            'usado'      => 0,
            'expiracion' => $expiracion,
            'created_at' => app_timestamp(),
        ]);

        if ($inserted === false) {
            log_message('error', 'No fue posible generar token de recuperacion para usuario {usuario_id}', ['usuario_id' => $usuario['id']]);
            return $respuesta;
        }

        $this->enviarCorreo($usuario, $token, $expiracion);
        return $respuesta;
    }

    public function restablecer(string $token, string $password): array
    {
        $registro = $this->tokenModel
            ->where('token', hash('sha256', $token))
            ->where('tipo', self::TOKEN_TYPE)
            ->first();

        if ($registro === null || (int) ($registro['usado'] ?? 0) === 1) {
            return $this->error('El enlace para restablecer la password no es valido.', 404);
        }

        if (strtotime((string) ($registro['expiracion'] ?? '')) < time()) {
            return $this->error('El enlace para restablecer la password ya expiro.', 410);
        }

        $usuario = $this->usuarioService->obtenerPorId((int) $registro['usuario_id']);

        if ($usuario === null) {
            return $this->error('La cuenta asociada al enlace ya no existe.', 404);
        }

        $actualizado = $this->usuarioService->actualizar((int) $usuario['id'], [
            'password'   => password_hash($password, PASSWORD_DEFAULT),
            'updated_at' => app_timestamp(),
        ]);

        if ($actualizado === null) {
            return $this->error('No fue posible actualizar la password.', 500);
        }

        $this->tokenModel->update((int) $registro['id'], ['usado' => 1]);
        $this->bitacoraService->registrar([
            'usuario_id'  => $usuario['id'],
            'modulo'      => 'auth',
            'accion'      => 'reset_password',
            'descripcion' => 'Password restablecida mediante enlace de recuperacion',
        ]);

        return ['success' => true, 'message' => 'Tu password se actualizo correctamente.', 'status' => 200];
    }

    private function enviarCorreo(array $usuario, string $token, string $expiracion): void
    {
        $email = Services::email();
        $fromEmail = (string) config('Email')->fromEmail;

        if ($fromEmail === '') {
            log_message('error', 'No hay remitente configurado para recuperacion de password.');
            return;
        }

        $frontendUrl = rtrim((string) env('app.frontendURL', 'http://localhost:8101'), '/');
        $resetUrl = $frontendUrl . '/restablecer-password?token=' . urlencode($token);
        $email->clear(true);
        $email->setFrom($fromEmail, (string) config('Email')->fromName ?: 'Boletitos');
        $email->setTo((string) $usuario['correo']);
        $email->setSubject('Restablece tu password - Boletitos');
        $email->setMessage(view('emails/recuperacion_password', compact('usuario', 'resetUrl', 'expiracion')));

        try {
            if (! $email->send(false)) {
                log_message('error', 'No fue posible enviar recuperacion de password para usuario {usuario_id}', ['usuario_id' => $usuario['id']]);
            }
        } catch (Throwable $exception) {
            log_message('error', 'Error al enviar recuperacion de password: {message}', ['message' => $exception->getMessage()]);
        }
    }

    private function error(string $message, int $status): array
    {
        return ['success' => false, 'message' => $message, 'errors' => ['token' => $message], 'status' => $status];
    }
}
