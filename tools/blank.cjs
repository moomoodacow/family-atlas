'use strict';
/** An atlas with one living person, no records yet, and a plain look that waits for the family's own. */
const blank = (name, title) => ({
  people: [{ id: 'start', name, living: true, parents: [] }],
  sources: [],
  atlas: {
    title, subject: name + '’s family', start: 'start', places: {}, featured: [], stories: [], notes: [],
    about: [
      { title: 'Who is here', text: 'The people that ' + name + ' descends from, and nobody else. A living person is a name on the tree and nothing more.' },
      { title: 'How sure we are', text: 'Proven rests on a record that was read. Probable means that the records fit and one step is missing. A family account was told at home. Unknown is a claim that nobody has backed up.' },
      { title: 'What a dashed line means', text: 'It joins two dated records on the map. It does not claim a route.' },
      { title: 'Who can see it', text: 'Anyone with the address. Search engines are told not to list it.' },
    ],
  },
  brand: { why: '', paper: '#f3f1ec', ink: '#26303a', accent: '#8a3f3a', first: '#a9bccb', second: '#d6bfa0', land: '#e6dfd0', sea: '#bccdd3' },
  mark: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
<title>Two lines that meet</title>
<circle cx="24" cy="24" r="22.6" fill="#f3f1ec" stroke="#26303a" stroke-width="1.6"/>
<path d="M14 12v8q0 6 10 6t10-6v-8M24 26v11" fill="none" stroke="#26303a" stroke-width="2.6" stroke-linecap="round"/>
</svg>
`,
});
module.exports = { blank };
