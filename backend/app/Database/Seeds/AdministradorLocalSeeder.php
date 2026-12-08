<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class AdministradorLocalSeeder extends Seeder
{
    public function run()
    {
        $now = date('Y-m-d H:i:s');
        $role = $this->db->table('roles')->where('nombre', 'admin')->get()->getRowArray();

        if (! $role) {
            throw new \RuntimeException('No existe el rol admin. Ejecuta primero BoletitosInitialSeeder.');
        }

        $email = 'admin@boletitos.local';
        $user = $this->db->table('usuarios')->where('correo', $email)->get()->getRowArray();
        $data = [
            'rol_id' => $role['id'],
            'nombre' => 'Administrador',
            'apellido' => 'Boletitos',
            'password' => password_hash('Admin2026!', PASSWORD_DEFAULT),
            'telefono' => '4490000000',
            'estado' => 'activo',
            'correo_verificado_at' => $now,
            'updated_at' => $now,
        ];

        if ($user) {
            $this->db->table('usuarios')->where('id', $user['id'])->update($data);
            return;
        }

        $this->db->table('usuarios')->insert($data + [
            'correo' => $email,
            'created_at' => $now,
        ]);
    }
}
