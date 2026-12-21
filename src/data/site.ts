export const site = {
  donationUrl: '',
  contact: {
    note: 'Contact details',
    phone: '',
    email: '',
  },
};

export function sitePath(path = '') {
  return import.meta.env.BASE_URL + path;
}
