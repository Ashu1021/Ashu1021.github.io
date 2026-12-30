'use strict';
const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const gh = 'https://github.com/Ashu1021';
const sections = [...document.querySelectorAll('main > section')];
const navLinks = [...$('navigation').querySelectorAll('a')];
const resume = 'Ashutosh-Roy-Resume.pdf';
const fmtDate = (d) =>
  new Date(d).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
function showTheme() {
  const dark = root.dataset.theme !== 'light';
  $('theme').innerHTML = svg(dark ? 'sun' : 'moon', 20);
  $('theme').setAttribute('aria-label', ($('theme').title = dark ? 'Light theme' : 'Dark theme'));
}
showTheme();
$('theme').onclick = () => {
  root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
  try {
    localStorage.setItem('ashu.appearance', root.dataset.theme);
  } catch {}
  showTheme();
};
function menu(open) {
  $('navigation').classList.toggle('open', open);
  $('menu').setAttribute('aria-expanded', open);
  $('menu').innerHTML = svg(open ? 'x' : 'menu', 22);
}
$('menu').onclick = () => menu(!$('navigation').classList.contains('open'));
document.addEventListener('click', (e) => {
  // The toggle swaps its SVG before the click reaches this listener.
  if ($('navigation').classList.contains('open') && !e.composedPath().includes($('menu'))) menu(false);
  if (e.target.closest('[data-close]')) e.target.closest('dialog').close();
  if (e.target.tagName === 'DIALOG') {
    const box = e.target.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
      e.target.close();
  }
});
let scrollFrame = 0;
const navState = () => {
  scrollFrame = 0;
  const distance = root.scrollHeight - window.innerHeight;
  const progress = distance > 0 ? Math.min(1, Math.max(0, window.scrollY / distance)) : 0;
  const nearEnd = distance > 0 && distance - window.scrollY <= 6;
  const here = nearEnd
    ? 'about'
    : sections.filter((s) => s.getBoundingClientRect().top <= window.innerHeight * 0.32).at(-1)?.id ||
      'overview';
  $('readProgress').style.transform = `scaleX(${progress})`;
  $('ask').classList.toggle('compact', window.scrollY > 6);
  for (const a of navLinks) {
    const on = a.hash === '#' + here;
    if (on === a.hasAttribute('aria-current')) continue;
    a.classList.toggle('active', on);
    if (on) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  }
};
function scheduleNav() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(navState);
}
window.addEventListener('scroll', scheduleNav, { passive: true });
window.addEventListener('resize', scheduleNav);
new ResizeObserver(scheduleNav).observe(document.body);
navState();

// Keep content accessible even before the observer runs. Animate the first
// entrance only, and skip entrances when navigation moves focus into a band.
const seenSections = new WeakSet();
const visibility = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    target.classList.toggle('away', !isIntersecting);
    if (!isIntersecting || !target.matches('.band') || seenSections.has(target)) continue;
    seenSections.add(target);
    if (!target.matches(':focus-within') && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      target.classList.add('revealed');
  }
});
for (const section of sections) {
  visibility.observe(section);
  section.addEventListener('animationend', (event) => {
    if (event.animationName === 'revealSection') section.classList.remove('revealed');
  });
  section.addEventListener('focusin', () => section.classList.remove('revealed'));
}
for (const el of document.querySelectorAll('.role, .map, #sync')) visibility.observe(el);
function pageVisibility() {
  root.classList.toggle('backgrounded', document.hidden);
}
pageVisibility();
document.addEventListener('visibilitychange', pageVisibility);
function filter(type, skillName = '') {
  for (const button of document.querySelectorAll('[data-filter]'))
    button.setAttribute('aria-pressed', button.dataset.filter === type);
  for (const button of $('coreSkills').children)
    button.setAttribute('aria-pressed', button.dataset.name === skillName);
  let count = 0;
  for (const project of $('projectCards').children) {
    project.hidden = skillName
      ? !project.dataset.skills.split(',').includes(skillName)
      : type !== 'all' && project.dataset.type !== type;
    if (!project.hidden) count++;
  }
  $('skillFilter').hidden = !skillName;
  if (skillName) {
    $('matches').textContent = `${count} ${count === 1 ? 'project' : 'projects'} using`;
    $('clearSkill').innerHTML = skillName + svg('x', 15);
    $('clearSkill').setAttribute('aria-label', 'Clear ' + skillName + ' filter');
  }
}
$('clearSkill').onclick = () => {
  filter('all');
  document.querySelector('[data-filter="all"]').focus({ preventScroll: true });
};
for (const button of document.querySelectorAll('[data-filter]'))
  button.onclick = () => filter(button.dataset.filter);

// One pending frame at most. Touch and reduced motion use the border alone.
const canTilt = matchMedia(
  '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
);
for (const card of $('projectCards').children) {
  let frame = 0,
    x = 0,
    y = 0;
  function resetTilt() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    card.classList.remove('tilting');
  }
  function tilt() {
    frame = 0;
    if (!canTilt.matches || card.hidden) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--tilt-x', (0.5 - (y - rect.top) / rect.height) * 4 + 'deg');
    card.style.setProperty('--tilt-y', ((x - rect.left) / rect.width - 0.5) * 5 + 'deg');
    card.classList.add('tilting');
  }
  card.addEventListener(
    'pointermove',
    (e) => {
      if (!canTilt.matches || e.pointerType !== 'mouse') return;
      x = e.clientX;
      y = e.clientY;
      if (!frame) frame = requestAnimationFrame(tilt);
    },
    { passive: true },
  );
  for (const event of ['pointerleave', 'pointercancel', 'focusin']) card.addEventListener(event, resetTilt);
  canTilt.addEventListener('change', resetTilt);
}
const skills = [
  [
    'Python',
    'braces',
    30,
    18,
    'I used Python’s standard library to fetch public GitHub data, validate usernames and serve DevScope from a local web server.',
    'devscope',
  ],
  [
    'pandas',
    'database',
    70,
    18,
    'I used pandas to find missing values, fill numeric gaps, remove duplicate rows and compare average marks across cities.',
    'marks',
  ],
  [
    'JavaScript',
    'code-xml',
    80,
    50,
    'The nearest neighbors demo runs in the browser. JavaScript counts the votes for each class and redraws the decision boundary on a canvas.',
    'knn',
  ],
  [
    'k-NN',
    'network',
    70,
    82,
    'In this demo, each new point takes the majority class of its closest examples. I measure accuracy on 60 separate test points.',
    'knn',
  ],
  [
    'REST APIs',
    'globe',
    30,
    82,
    'I use the GitHub API in DevScope to follow repository pages, remove duplicates and show when the available data is incomplete.',
    'devscope',
  ],
  [
    'Charts',
    'chart-column',
    20,
    50,
    'I built contribution calendars, language charts and profile comparisons. The Missing Marks demo lets you see how cleaning choices affect a chart.',
    'marks',
  ],
];
const graph = skills
  .map((s, i) => `<line id="line${i}" x1="50%" y1="50%" x2="${s[2]}%" y2="${s[3]}%"/>`)
  .join('');
$('network').innerHTML =
  `<svg class="graph" aria-hidden="true">${graph}</svg><div class="hub">${svg('brain-circuit', 28)}</div>` +
  skills
    .map(
      ([name, ic, x, y], i) =>
        `<button type="button" style="left:${x}%;top:${y}%" data-skill="${i}" aria-controls="skillDetail">${svg(ic, 16)}${name}</button>`,
    )
    .join('');
function skill(i) {
  for (const b of $('network').querySelectorAll('button')) {
    const on = Number(b.dataset.skill) === i;
    b.setAttribute('aria-pressed', on);
    $('line' + b.dataset.skill).classList.toggle('on', on);
  }
  const [name, , , , description, demo] = skills[i];
  const project = { devscope: 'DevScope', marks: 'Missing Marks', knn: 'Nearest Neighbors' }[demo];
  $('skillDetail').innerHTML =
    `<div class="skillCode">Skill 0${i + 1} / 06</div><h3>${name}</h3><p>${description}</p><button class="inline" data-demo="${demo}">Explore ${project} ${svg('arrow-up-right', 16)}</button>`;
}
for (const b of $('network').querySelectorAll('button')) b.onclick = () => skill(Number(b.dataset.skill));
skill(0);

// Keep the six targets fixed in the viewfinder while the point cloud turns.
// Labels, keyboard access and touch hit areas all belong to the same buttons.
const pins = [
  [33, 26],
  [67, 26],
  [67, 74],
  [78, 50],
  [33, 74],
  [22, 50],
];
skills.forEach(([name], i) => {
  const [x, y] = pins[i];
  const node = document.createElement('button');
  node.className = 'corePin ' + (x < 50 ? 'west' : 'east');
  node.style.left = x + '%';
  node.style.top = y + '%';
  node.dataset.name = name;
  node.innerHTML = `<span>${name}</span>`;
  node.setAttribute('aria-pressed', 'false');
  node.setAttribute('aria-controls', 'projectCards skillDetail');
  node.setAttribute('aria-label', 'Show projects using ' + name);
  node.onclick = () => {
    const showMatches = () => {
      skill(i);
      filter('skill', name);
      $('clearSkill').focus({ preventScroll: true });
      $('projects').scrollIntoView({ block: 'start' });
    };
    const viewer = node.closest('dialog');
    if (viewer) {
      viewer.addEventListener('close', showMatches, { once: true });
      viewer.close();
    } else showMatches();
  };
  $('coreSkills').append(node);
});

// The dated contribution calendar stays separate from GitHub REST totals.
let totals = snapshot;
function stats(data, note) {
  totals = data;
  $('stats').innerHTML = [
    ['folder-code', 'Public repos', data.repos],
    ['braces', 'Languages', data.languages],
    ['git-branch', 'Repos pushed · 90d', data.recent],
  ]
    .map(
      ([ic, name, n]) =>
        `<div><span>${svg(ic, 17)}${name}</span><strong>${n.toLocaleString('en-US')}</strong></div>`,
    )
    .join('');
  $('fetchState').textContent = note + ' · ' + fmtDate(data.fetched);
}
function calendar() {
  const rows = snapshot.days;
  const sum = rows.reduce((total, r) => total + r[1], 0);
  $('calTitle').textContent = sum + ' contributions';
  $('calDates').textContent = fmtDate(rows[0][0]) + ' – ' + fmtDate(rows.at(-1)[0]) + ' · Snapshot';
  const max = Math.max(1, ...rows.map((r) => r[1]));
  const firstDay = new Date(rows[0][0]).getUTCDay();
  const grid = $('calendar');
  grid.innerHTML = rows
    .map(([day, n], i) => {
      const label = fmtDate(day) + ' · ' + n + ' contribution' + (n === 1 ? '' : 's');
      return `<button class="l${Math.ceil((n / max) * 4)}" aria-label="${label}" title="${label}" tabindex="${i === rows.length - 1 ? 0 : -1}" ${!i ? 'style="grid-row:' + (firstDay + 1) + '"' : ''}></button>`;
    })
    .join('');
  function select(e) {
    if (e.target.title) $('readDate').textContent = e.target.title;
  }
  for (const event of ['click', 'pointerover', 'focusin']) grid.addEventListener(event, select);
  grid.onkeydown = (e) => {
    const d = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }[e.key];
    if (!d) return;
    e.preventDefault();
    const i = [...grid.children].indexOf(e.target);
    if (grid.children[i + d]) {
      e.target.tabIndex = -1;
      grid.children[i + d].tabIndex = 0;
      grid.children[i + d].focus();
    }
  };
  grid.parentElement.scrollLeft = grid.scrollWidth;
}
calendar();
stats(snapshot, 'Saved stats');
async function refresh() {
  if ($('sync').disabled) return;
  $('sync').disabled = true;
  $('fetchState').textContent = 'Checking GitHub…';
  const ctrl = new AbortController(),
    timer = setTimeout(() => ctrl.abort(), 9000);
  const api = async (path) => {
    const res = await fetch('https://api.github.com/users/Ashu1021' + path, {
      signal: ctrl.signal,
      credentials: 'omit',
    });
    if (!res.ok) throw Error();
    return res.json();
  };
  try {
    const [u, repos] = await Promise.all([api(''), api('/repos?type=owner&per_page=100')]);
    if (!Array.isArray(repos) || typeof u.public_repos !== 'number') throw Error();
    for (let page = 2; repos.length < u.public_repos && page <= 5; page++) {
      const batch = await api('/repos?type=owner&per_page=100&page=' + page);
      if (!batch.length) break;
      repos.push(...batch);
    }
    const unique = [...new Map(repos.map((r) => [r.id, r])).values()];
    const fetched = Date.now();
    const cutoff = fetched - 90 * 86400000;
    const languages = new Set(unique.map((r) => r.language).filter(Boolean)).size;
    const recent = unique.filter(
      (r) => Date.parse(r.pushed_at) >= cutoff && Date.parse(r.pushed_at) <= fetched,
    ).length;
    stats(
      {
        repos: u.public_repos,
        followers: u.followers,
        stars: unique.reduce((s, r) => s + r.stargazers_count, 0),
        languages,
        recent,
        fetched,
      },
      unique.length < u.public_repos
        ? 'GitHub · Based on ' + unique.length + ' repos'
        : 'Updated from GitHub',
    );
  } catch {
    stats(totals, 'GitHub unavailable · Last saved stats');
  } finally {
    clearTimeout(timer);
    $('sync').disabled = false;
  }
}
$('sync').onclick = refresh;
const observe = new IntersectionObserver(
  ([e]) => {
    if (e.isIntersecting) {
      observe.disconnect();
      refresh();
    }
  },
  { rootMargin: '100px' },
);
observe.observe($('activity'));

function link(label, url) {
  const a = document.createElement('a');
  a.textContent = label + ' ↗';
  a.href = url;
  if (url.startsWith('#'))
    a.onclick = () => {
      if (url === '#projects') filter('all');
      a.closest('dialog')?.close();
    };
  else if (url === resume) a.download = resume;
  else {
    a.target = '_blank';
    a.rel = 'noopener';
  }
  return a;
}
function entry(area, content, className = '', action) {
  const p = document.createElement('p');
  p.textContent = content;
  p.className = className;
  if (action) p.append(link(...action));
  area.append(p);
  area.scrollTop = area.scrollHeight;
}
// A small, local TF-IDF retrieval model. All answers are curated and scoped to this site.
const faq = [
  [
    'projects portfolio project examples work built apps demos creations show me projects',
    'Explore DevScope for GitHub analysis, Nearest Neighbors for classification, and Missing Marks for a pandas data-cleaning example.',
    ['Open the Experiment Lab', '#projects'],
  ],
  [
    'devscope git github analyzer comparison dashboard repos repository stars profile friends api',
    'DevScope compares GitHub profiles and individual repositories. It uses Python and JavaScript and loads up to 500 public repositories per account. Try Compare friends on Home.',
    ['Try DevScope', 'devscope.html'],
  ],
  [
    'skills skill language coding stack technologies tools programming tech python javascript frameworks',
    'Ashutosh uses Python, pandas, JavaScript and the GitHub REST API. His projects cover data cleaning, visualization and nearest neighbor classification.',
    ['Explore skills', '#skills'],
  ],
  [
    'university college education degree study student school bca studying course qualifications academic background',
    'Ashutosh is pursuing a BCA specializing in Artificial Intelligence and Machine Learning at Manav Rachna International Institute of Research and Studies.',
    ['Read about Ashutosh', '#about'],
  ],
  [
    'contact email phone hire reach him social linkedin connect message link address github handle username talk',
    'Ashutosh shares his GitHub profile as his public contact. His handle is @Ashu1021.',
    ['Visit GitHub', gh],
  ],
  [
    'resume cv download pdf curriculum vitae',
    'Download a one-page résumé covering Ashutosh’s education, projects and skills.',
    ['Download PDF', resume],
  ],
  [
    'internship internships opportunities job role seeking looking career goals future available availability objective interests',
    'He is looking for an AI/ML internship focused on preparing datasets, visualizing data and learning how to evaluate models on unseen examples.',
    ['View résumé', resume],
  ],
  [
    'machine learning models algorithms ml ai classification nearest neighbors neighbours knn k-nn accuracy classifier training predictions experiment',
    'Nearest Neighbors lets you change the vote size and move a point between two classes. It reports accuracy on 60 held-out synthetic points.',
    ['See experiments', '#projects'],
  ],
  [
    'data cleaning missing marks scores values pandas csv preprocessing imputation student records',
    'In Missing Marks, two Mumbai scores are absent. Filling them with the global mean changes Mumbai’s average from 93.00 to 87.88.',
    ['View the demo', '#projects'],
  ],
  [
    'stats statistics contributions activity commits followers count repositories public stars',
    'The Activity Monitor counts public repositories, distinct primary languages and repositories with a push in the past 90 days. For stars and followers, run stats in the terminal.',
    ['Open activity', '#activity'],
  ],
  [
    'who ashutosh roy ashu about yourself bio introduction introduce person tell ashutosh roy',
    'Ashutosh Roy is a BCA student specializing in AI and machine learning. He builds Python data tools and is looking for an internship.',
    ['Operator profile', '#about'],
  ],
  [
    'assistant chat chatbot terminal commands website design how built site work help',
    'This guide runs locally and uses text similarity to find a saved answer. Try asking about DevScope, the résumé or internship goals. Press Ctrl K to open the command terminal.',
  ],
];
const tokens = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/k-nn/g, 'knn')
    .match(/[a-z0-9]+/g)
    ?.filter(
      (w) =>
        w.length > 1 &&
        ![
          'the',
          'he',
          'she',
          'his',
          'her',
          'is',
          'how',
          'and',
          'are',
          'does',
          'you',
          'for',
          'me',
          'your',
          'of',
          'it',
          'can',
          'to',
          'an',
          'do',
          'in',
          'on',
          'what',
          'has',
          'this',
          'which',
          'with',
          'as',
        ].includes(w),
    ) || [];
const docs = faq.map(([q]) => tokens(q));
const vocabulary = new Set(docs.flat());
const idf = new Map(
  [...vocabulary].map((word) => [
    word,
    Math.log((1 + docs.length) / (1 + docs.filter((d) => d.includes(word)).length)) + 1,
  ]),
);
function vector(words) {
  const v = new Map();
  for (const word of words) if (idf.has(word)) v.set(word, (v.get(word) || 0) + idf.get(word));
  const len = Math.hypot(...v.values()) || 1;
  for (const [word, n] of v) v.set(word, n / len);
  return v;
}
const index = docs.map(vector);
function answer(question) {
  entry($('chat'), question, 'visitor');
  const words = tokens(question),
    specific = words.filter((w) => !['ashutosh', 'roy', 'ashu'].includes(w));
  const q = vector(specific.length ? specific : words);
  const scores = index.map((v) => [...q].reduce((total, [w, n]) => total + (v.get(w) || 0) * n, 0));
  const best = Math.max(...scores);
  if (best < 0.13) {
    entry(
      $('chat'),
      'I can help with Ashutosh’s projects, skills, education, résumé or internship goals. Which would you like to explore?',
    );
  } else {
    const [, text, action] = faq[scores.indexOf(best)];
    entry($('chat'), text, '', action);
  }
}
function ask() {
  $('assistant').showModal();
  $('question').focus();
}
$('ask').onclick = ask;
$('chatForm').onsubmit = (e) => {
  e.preventDefault();
  const text = $('question').value.trim();
  if (text) answer(text);
  $('question').value = '';
  $('question').focus();
};
document.querySelectorAll('.prompts button').forEach((b) => (b.onclick = () => answer(b.textContent)));

// Only predefined navigation and display commands are recognized.
const commandGroups = {
  Navigate: ['overview', 'projects', 'skills', 'activity', 'about'],
  Explore: ['knn', 'marks', 'devscope', 'stats', 'ask', 'whoami'],
  Links: ['github', 'contact', 'resume', 'cv'],
  Display: ['help', 'theme', 'clear', 'exit'],
};
const commands = Object.values(commandGroups).flat();
const cmdInput = $('cmd');
function suggestions() {
  const prefix = cmdInput.value.trim().toLowerCase();
  if (!prefix || commands.includes(prefix)) return [];
  return commands.filter((cmd) => cmd.startsWith(prefix));
}
function commandHint() {
  const matches = suggestions();
  $('cmdHint').textContent = matches.length
    ? 'Tab → ' + matches[0] + (matches.length > 1 ? '  ·  Also ' + matches.slice(1).join(', ') : '')
    : 'Tab to complete · ↑ ↓ for history';
}
cmdInput.addEventListener('input', commandHint);
const historyBuffer = [];
let cursor = 0;
function terminal() {
  commandHint();
  if (!$('log').children.length)
    entry($('log'), 'ASHU.OS  /  Portfolio terminal\nType help to list the available commands.', 'command');
  $('terminal').showModal();
  $('cmd').focus();
}
$('termBtn').onclick = terminal;
$('cmdForm').onsubmit = (e) => {
  e.preventDefault();
  const input = $('cmd').value.trim();
  if (!input) return;
  const cmd = input.toLowerCase();
  historyBuffer.push(input);
  cursor = historyBuffer.length;
  $('cmd').value = '';
  commandHint();
  entry($('log'), 'ashu ~ $ ' + input, 'command');
  if (commandGroups.Navigate.includes(cmd)) {
    $('terminal').close();
    if (cmd === 'projects') filter('all');
    const heading = $(cmd).querySelector('h1,h2');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    if (location.hash === '#' + cmd) $(cmd).scrollIntoView();
    else location.hash = cmd;
    return;
  }
  switch (cmd) {
    case 'help':
      entry(
        $('log'),
        Object.entries(commandGroups)
          .map(([label, items]) => label.padEnd(10) + items.join(' · '))
          .join('\n'),
      );
      break;
    case 'clear':
      $('log').replaceChildren();
      break;
    case 'exit':
      $('terminal').close();
      break;
    case 'knn':
    case 'marks':
    case 'devscope':
      $('terminal').close();
      experiments.open(cmd);
      break;
    case 'theme':
      $('theme').click();
      entry($('log'), 'Switched to ' + root.dataset.theme + ' mode.');
      break;
    case 'ask':
      $('terminal').close();
      ask();
      break;
    case 'contact':
    case 'github':
      entry($('log'), 'GitHub is my public contact.', '', ['@Ashu1021', gh]);
      break;
    case 'resume':
    case 'cv':
      entry($('log'), 'Ashutosh Roy · AI/ML internship résumé', '', ['Download PDF', resume]);
      break;
    case 'stats':
      entry(
        $('log'),
        totals.repos +
          ' public repositories · ' +
          totals.stars +
          ' stars · ' +
          totals.followers +
          ' followers\n' +
          $('fetchState').textContent,
      );
      break;
    case 'whoami':
      entry($('log'), 'Ashutosh Roy · BCA student · AI & Machine Learning');
      break;
    default:
      entry($('log'), 'Unknown command. Type help to see available commands.');
  }
};
$('cmd').onkeydown = (e) => {
  if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
  if (e.key === 'Tab') {
    // Let Tab move focus normally on empty, unknown, and complete commands.
    const [match] = suggestions();
    if (!match) return;
    e.preventDefault();
    cmdInput.value = match;
    commandHint();
    return;
  }
  if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
    e.preventDefault();
    cursor = Math.min(historyBuffer.length, Math.max(0, cursor + (e.key === 'ArrowUp' ? -1 : 1)));
    $('cmd').value = historyBuffer[cursor] || '';
    commandHint();
  }
};
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') menu(false);
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if ($('terminal').open) $('terminal').close();
    else if (!document.querySelector('dialog[open]')) terminal();
  }
});
