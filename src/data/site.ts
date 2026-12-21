import type { Lang } from './i18n';

export const site = {
  brand: {
    el: 'Logo / name',
    en: 'Logo / name',
  },
  footerName: {
    el: 'Name',
    en: 'Name',
  },
  donationUrl: '',
  contact: {
    note: {
      el: 'Contact details',
      en: 'Contact details',
    },
    phone: '',
    email: '',
  },
  copy: {
    el: {
      heroTitle: 'Hero title',
      heroDescription: 'Hero description',
      aboutTitle: 'About title',
      aboutDescription: 'About description',
      availableDescription: 'Section description',
      tabAvailableDescription: 'Available dogs description',
      tabAdoptedDescription: 'Adopted dogs description',
      donationDescription: 'Donation description',
    },
    en: {
      heroTitle: 'Hero title',
      heroDescription: 'Hero description',
      aboutTitle: 'About title',
      aboutDescription: 'About description',
      availableDescription: 'Section description',
      tabAvailableDescription: 'Available dogs description',
      tabAdoptedDescription: 'Adopted dogs description',
      donationDescription: 'Donation description',
    },
  },
} as const;

export function siteCopy(lang: Lang) {
  return site.copy[lang];
}

export function siteContact(lang: Lang) {
  return {
    note: site.contact.note[lang],
    phone: site.contact.phone,
    email: site.contact.email,
  };
}

export function telHref(phone: string) {
  return `tel:${phone.replace(/\s+/g, '')}`;
}

export function mailtoHref(email: string, subject?: string) {
  const query = subject ? `?subject=${encodeURIComponent(subject)}` : '';
  return `mailto:${email}${query}`;
}
