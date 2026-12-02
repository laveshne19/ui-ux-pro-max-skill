/*
  JOORA KING - SITE SETTINGS
  Edit this file to change size prices, minimum order, WhatsApp number,
  contact details and the colour list. No other file needs to change.
*/
window.JK = {
  brand: {
    name: 'Joora King',
    legalName: 'Joora King',   // shown in footer and policy pages
    phone: '+91 99967 55666',
    email: '',        // e.g. 'orders@jooraking.in'  (leave empty to hide)
    address: '',      // full business address
    gstin: '',        // e.g. '03ABCDE1234F1Z5'
    instagram: ''     // full profile URL
  },

  /* Order channel: all orders are sent to this WhatsApp number. Digits only, with country code. */
  whatsapp: '919996755666',
  domain: 'jooraking.in',
  url: 'https://jooraking.in',

  /* Minimum units per order. Any mix of colours and sizes counts toward it. */
  moq: 7,
  currency: '\u20B9',

  sizes: {
    S: { name: 'Small',  age: 'Age 4-7',  price: 50 },
    M: { name: 'Medium', age: 'Age 8-11', price: 60 },
    L: { name: 'Large',  age: 'Age 12-15', price: 70 }
  },

  families: {
    neutral: 'Neutrals', blue: 'Blues', red: 'Reds and pinks',
    green: 'Greens', warm: 'Yellows and oranges', plum: 'Purples and browns'
  },

  /* name, hex colour, family. Add, remove or rename freely. */
  colours: [
    ['White','#F6F4EF','neutral'],['Ivory','#F1EBDA','neutral'],['Cream','#EADFC6','neutral'],['Beige','#DCC8A8','neutral'],['Camel','#BE9A70','neutral'],['Silver','#BDBDBD','neutral'],['Lavender Grey','#A59FB5','neutral'],['Charcoal','#4F4F52','neutral'],['Black','#131313','neutral'],
    ['Navy Blue','#172554','blue'],['Royal Blue','#2F5FB3','blue'],['Surmai','#41618F','blue'],['Sky Blue','#9CC4E6','blue'],['Powder Blue','#BAD3EE','blue'],['Ice Blue','#D3E6F3','blue'],['Teal','#2A93A1','blue'],['Turquoise','#3CC1B0','blue'],
    ['Scarlet Red','#E3261F','red'],['Crimson','#D1203A','red'],['Cherry Red','#A8102A','red'],['Maroon','#6E1522','red'],['Wine','#5E1230','red'],['Rani Pink','#E4488E','red'],['Rose Pink','#E7A8C3','red'],['Baby Pink','#F3D3DE','red'],['Blush','#F2C4BE','red'],['Salmon','#F0988A','red'],['Peach','#F6B99B','red'],
    ['Sage Green','#B3CD9E','green'],['Pista Green','#A7D08C','green'],['Mint','#A8DDBA','green'],['Lime','#8DC63F','green'],['Olive','#9A982C','green'],['Forest Green','#2F5E34','green'],['Bottle Green','#1D4B2C','green'],
    ['Kesari','#EE8A22','warm'],['Burnt Orange','#DD5F1E','warm'],['Basanti','#F8C61C','warm'],['Mustard','#E0AE36','warm'],['Lemon','#F7E58A','warm'],['Butter','#FBEFB0','warm'],
    ['Lilac','#C6B1E6','plum'],['Orchid','#A874A9','plum'],['Chocolate Brown','#6A432A','plum'],['Coffee','#4A2D20','plum']
  ]
};
