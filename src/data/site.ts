export const site = {
  donationUrl: '',
  contact: {
    note: 'Contact details',
    phone: '',
    email: '',
  },
};

export function sitePath(path = '') {
  return import.meta.env.BASE_URL + path.replace(/^\/+/, '');
}

export function telHref(phone: string) {
  return `tel:${phone.replace(/\s+/g, '')}`;
}

export function mailtoHref(email: string, subject?: string) {
  const query = subject ? `?subject=${encodeURIComponent(subject)}` : '';
  return `mailto:${email}${query}`;
}
