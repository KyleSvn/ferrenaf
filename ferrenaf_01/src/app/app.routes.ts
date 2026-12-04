import { Routes } from '@angular/router';
import { rolGuard } from './services/rolguard';
import { Login } from './pages/login/login';
import { Registro } from './pages/registro/registro';
import { Principalrol } from './pages/principalrol/principalrol';
import { Principalusuario } from './pages/principalusuario/principalusuario';
import { Principalcategoriarecurso } from './pages/principalcategoriarecurso/principalcategoriarecurso';
import { Principalrecurso } from './pages/principalrecurso/principalrecurso';
import { Principalsolicitud } from './pages/principalsolicitud/principalsolicitud';
import { Principalvisitatecnica } from './pages/principalvisitatecnica/principalvisitatecnica';
import { Principalvisitarecurso } from './pages/principalvisitarecurso/principalvisitarecurso';
import { Principalvisitaevidencia } from './pages/principalvisitaevidencia/principalvisitaevidencia';
import { Principalcotizacion } from './pages/principalcotizacion/principalcotizacion';
import { Principalpdfcotizacion } from './pages/principalpdfcotizacion/principalpdfcotizacion';

// Cada panel está protegido por rol. El menú que se ve arriba está escrito en app.html
export const routes: Routes = [
  { path: 'login', component: Login },
  { path: 'registro', component: Registro },
  {
    path: 'admin',
    canActivate: [rolGuard],
    runGuardsAndResolvers: 'always',
    data: { rol: 'ADMIN' },
    children: [
      { path: '', redirectTo: 'roles', pathMatch: 'full' },
      { path: 'roles', component: Principalrol },
      { path: 'usuarios', component: Principalusuario },
      { path: 'categorias-recurso', component: Principalcategoriarecurso },
      { path: 'recursos', component: Principalrecurso },
      { path: 'solicitudes', component: Principalsolicitud },
      { path: 'solicitudes-adjuntos', redirectTo: 'solicitudes', pathMatch: 'full' },
      { path: 'visitas-tecnicas', component: Principalvisitatecnica },
      { path: 'visitas-recursos', component: Principalvisitarecurso },
      { path: 'visitas-evidencias', component: Principalvisitaevidencia },
      { path: 'cotizaciones', component: Principalcotizacion },
      { path: 'pdf-cotizaciones', component: Principalpdfcotizacion },
    ],
  },
  {
    path: 'tecnico',
    canActivate: [rolGuard],
    runGuardsAndResolvers: 'always',
    data: { rol: 'TECNICO' },
    children: [
      { path: '', redirectTo: 'visitas-tecnicas', pathMatch: 'full' },
      { path: 'visitas-tecnicas', component: Principalvisitatecnica },
      { path: 'visitas-recursos', component: Principalvisitarecurso },
      { path: 'visitas-evidencias', component: Principalvisitaevidencia },
      { path: 'recursos', component: Principalrecurso },
    ],
  },
  {
    path: 'cliente',
    canActivate: [rolGuard],
    runGuardsAndResolvers: 'always',
    data: { rol: 'CLIENTE' },
    children: [
      { path: '', redirectTo: 'solicitudes', pathMatch: 'full' },
      { path: 'solicitudes', component: Principalsolicitud },
      { path: 'solicitudes-adjuntos', redirectTo: 'solicitudes', pathMatch: 'full' },
      { path: 'cotizaciones', redirectTo: 'pdf-cotizaciones', pathMatch: 'full' },
      {
        path: 'pago-de-prueba/:id',
        loadComponent: () => import('./pages/pagoprueba/pagoprueba').then(m => m.Pagoprueba),
      },
      { path: 'pdf-cotizaciones', component: Principalpdfcotizacion },
    ],
  },
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' },
];
