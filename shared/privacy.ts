// The privacy page, as data: the app draws it and the Worker writes it into the first HTML.
// Keep it true: every line describes something the code does. Change it together with worker/routes/public.ts
// (clicks), worker/maintenance.ts (deletion) and anything new kept in the browser.
export const PRIVACY_META = { title: 'Privacy — Raccoon Hub', description: 'What Raccoon Hub records when you visit, how long it is kept and who else is involved.' };
export const PRIVACY_UPDATED = '2026-12-27';
export const PRIVACY_INTRO = 'You can use Raccoon Hub without an account. We don’t show adverts, sell your data or use advertising cookies.';

export interface PrivacySection { title: string; text: string[]; list?: string[] }

export const PRIVACY_SECTIONS: readonly PrivacySection[] = [
  {
    title: 'When you open a find on Amazon',
    text: ['We record the click, so we know which finds are useful. Each record holds:'],
    list: [
      'which find it was, when, and the Amazon link it opened',
      'where on the site you clicked, and the name of the website that sent you here, if your browser shares it',
      'whether you used a phone, tablet or computer',
      'your country',
      'a scrambled code made from your IP address and browser details, so we can count visitors. It changes every day, and we don’t store the IP address with the click',
    ],
  },
  { title: 'How long we keep it', text: ['Click records are deleted automatically after about 90 days.'] },
  {
    title: 'What stays in your browser',
    text: [
      'Your saved lists, light or dark mode, your pet’s name and look, and whether you closed a banner are kept in your own browser. We don’t receive them. Clearing this site’s data in your browser removes them.',
      'If you share a list, its link contains the list’s name and finds. Anyone with the link can see them.',
      'Visitors get no cookies from us. A sign-in cookie is used only for the site’s owner.',
    ],
  },
  {
    title: 'Who else is involved',
    text: ['These companies help the site work. Those your browser connects to can see your IP address, as with any website:'],
    list: [
      'Cloudflare runs the site',
      'Sentry receives error types and script locations when the live storefront encounters a browser error. We exclude form values, page addresses and account details',
      'Neon stores the click records described above',
      'Upstash holds a short-lived count of requests for each IP address, to stop abuse',
      'Amazon, Cloudinary and Unsplash may supply product and setup photos directly to your browser',
    ],
  },
  {
    title: 'Amazon',
    text: ['As an Amazon Associate I earn from qualifying purchases. When you open a link to Amazon, Amazon can see that you came from Raccoon Hub and may use cookies to record it. Amazon’s own privacy notice covers what happens there. We never see your name, address or payment details.'],
  },
  { title: 'Changes', text: ['If what we record changes, we will update this page and the date at the top.'] },
];
