<?php

namespace App\Controllers;

class Home extends BaseController
{
    public function index()
    {
        return $this->response
            ->setStatusCode(302)
            ->setHeader('Location', 'https://loyal-blue-coyote-63.hostingersite.com/app/');
    }
}
