const calendarArt = {
  'iihf-u18-2027': 'AI постер',
  'fiba-3x3-asia-2027': 'FIBA · архивын зураг',
  'ijf-ulaanbaatar-2027': 'AI постер',
  'uww-ulaanbaatar-2027': 'UWW · холбооны зураг',
  'iihf-senior-2027': 'AI постер',
  'fiba-asia-qualifiers-2027': 'FIBA · холбооны зураг'
};

export function eventPoster(event) {
  if (event.poster) return { src: event.poster };
  if (Object.hasOwn(calendarArt, event.id)) {
    return { src: '/rainy/calendar/' + event.id + '.webp', credit: calendarArt[event.id] };
  }
  if (event.participation === 'pending') {
    const artBySport = {
      Wrestling: 'uww-ulaanbaatar-2027', Judo: 'ijf-ulaanbaatar-2027',
      Basketball: 'fiba-3x3-asia-2027', Hockey: 'iihf-senior-2027'
    };
    const art = artBySport[event.category];
    return { src: art ? '/rainy/calendar/' + art + '.webp' : '/rainy/stadium.webp', credit: 'Сэдэвчилсэн зураг' };
  }
  return null;
}
