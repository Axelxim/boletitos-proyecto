<?php

namespace App\Database\Seeds;

use CodeIgniter\Database\Seeder;

class EventoLimiteBoletosSeeder extends Seeder
{
    public function run()
    {
        $now = date('Y-m-d H:i:s');
        $title = 'Voces de Invierno';
        $previousTitle = 'Evento Prueba — Límite 2 Boletos';

        $existing = $this->db->table('eventos')
            ->groupStart()
                ->where('titulo', $title)
                ->orWhere('titulo', $previousTitle)
            ->groupEnd()
            ->get()
            ->getRowArray();

        if ($existing) {
            $this->db->table('eventos')->where('id', $existing['id'])->update([
                'titulo' => $title,
                'descripcion' => 'Una velada de música de cámara con artistas locales.',
                'fecha_inicio' => '2027-03-20 19:00:00',
                'fecha_fin' => '2027-03-20 21:00:00',
                'fecha_evento' => '2027-03-20',
                'hora_evento' => '19:00:00',
                'updated_at' => $now,
            ]);
            $this->db->table('tipos_boletos')
                ->where('evento_id', $existing['id'])
                ->update([
                    'nombre' => 'Entrada general',
                    'descripcion' => 'Acceso general para Voces de Invierno.',
                    'cantidad_total' => 2,
                    'cantidad_disponible' => 2,
                    'max_por_compra' => 0,
                    'updated_at' => $now,
                ]);
            return;
        }

        $category = $this->db->table('categorias')->where('nombre', 'Teatro')->get()->getRowArray();
        $venue = $this->db->table('sedes')->where('nombre', 'Teatro Central')->get()->getRowArray();

        if (! $category || ! $venue) {
            throw new \RuntimeException('Ejecuta primero EventosPruebaSeeder para crear la categoría y sede de prueba.');
        }

        $this->db->transStart();
        $this->db->table('eventos')->insert([
            'categoria_id' => $category['id'],
            'sede_id' => $venue['id'],
            'titulo' => $title,
            'descripcion' => 'Una velada de música de cámara con artistas locales.',
            'lugar' => $venue['nombre'],
            'direccion' => $venue['direccion'],
            'fecha_inicio' => '2027-03-20 19:00:00',
            'fecha_fin' => '2027-03-20 21:00:00',
            'fecha_evento' => '2027-03-20',
            'hora_evento' => '19:00:00',
            'estado' => 'publicado',
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        $eventId = $this->db->insertID();
        $this->db->table('evento_metricas')->insert([
            'evento_id' => $eventId,
            'vistas' => 0,
            'clicks' => 0,
            'busquedas' => 0,
            'ventas' => 0,
            'boletos_vendidos' => 0,
            'score' => 0,
            'updated_at' => $now,
        ]);
        $this->db->table('tipos_boletos')->insert([
            'evento_id' => $eventId,
            'nombre' => 'Entrada general',
            'descripcion' => 'Acceso general para Voces de Invierno.',
            'precio' => 100.00,
            'cantidad_total' => 2,
            'cantidad_disponible' => 2,
            'max_por_compra' => 0,
            'estado' => 'activo',
            'created_at' => $now,
            'updated_at' => $now,
        ]);
        $this->db->transComplete();

        if (! $this->db->transStatus()) {
            throw new \RuntimeException('No fue posible crear el evento de límite de boletos.');
        }
    }
}
