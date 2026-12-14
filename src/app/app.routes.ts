import { Routes } from '@angular/router';
import { HomePageComponent } from './pages/home-page/home-page.component';

export const routes: Routes = [
  {
    path: '',
    component: HomePageComponent,
    title: 'MindKatha | Psychologist & Therapist in Viman Nagar, Pune'
  },
  { path: 'home-demo', redirectTo: '', pathMatch: 'full' },
  {
    path: 'about',
    loadComponent: () =>
      import('./pages/about-page/about-page.component').then((m) => m.AboutPageComponent),
    title: 'Leona Lahkar | RCI-Registered Clinical Psychologist in Pune'
  },
  {
    path: 'services',
    loadComponent: () =>
      import('./pages/services-page/services-page.component').then((m) => m.ServicesPageComponent),
    title: 'Therapy, Counselling & Adult ADHD Assessment in Pune | MindKatha'
  },
  { path: 'services-page', redirectTo: 'services', pathMatch: 'full' },
  { path: 'specializations', redirectTo: 'services', pathMatch: 'full' },
  { path: 'insights', redirectTo: 'services', pathMatch: 'full' },
  {
    path: 'contact',
    loadComponent: () =>
      import('./pages/contact-page/contact-page.component').then((m) => m.ContactPageComponent),
    title: 'Psychology Clinic in Viman Nagar, Pune | Contact MindKatha'
  },
  {
    path: 'book',
    loadComponent: () =>
      import('./pages/booking-page/booking-page.component').then((m) => m.BookingPageComponent),
    title: 'Book a Therapy Session in Pune or Online | MindKatha'
  },
  {
    path: 'legal',
    loadComponent: () =>
      import('./pages/legal-page/legal-page.component').then((m) => m.LegalPageComponent),
    title: 'Legal, Privacy Policy & Clinical Informed Consent | MindKatha'
  },
  {
    path: 'privacy',
    loadComponent: () =>
      import('./pages/legal-page/legal-page.component').then((m) => m.LegalPageComponent),
    title: 'Privacy Policy & DPDP Act 2023 Compliance | MindKatha'
  },
  {
    path: 'terms',
    loadComponent: () =>
      import('./pages/legal-page/legal-page.component').then((m) => m.LegalPageComponent),
    title: 'Terms of Service & Cancellation Policy | MindKatha'
  },
  {
    path: 'consent',
    loadComponent: () =>
      import('./pages/legal-page/legal-page.component').then((m) => m.LegalPageComponent),
    title: 'Clinical Informed Consent & Ethical Scope | MindKatha'
  },
  { path: '**', redirectTo: '' }
];
