/* Ask Team Thrive: instant answers to common questions.
   The suggested questions use written answers from the How It Works and Pricing & FAQ pages.
   With AI off, typed questions are matched to those answers in the browser and nothing is sent.
   With AI on, typed questions go to /api/ask, and the written answers are the backup. */
(function () {
  if (window.__ttAsk) return;
  window.__ttAsk = true;

  var AI = false;

  /* A private preview link (#ask-preview=code) turns AI on for that tab only.
     The server checks the code, so a made-up one does nothing. */
  var code = null;
  try {
    var m = location.hash.match(/^#ask-preview=([a-f0-9]{32,64})$/);
    if (m) { sessionStorage.setItem('ttAskPreview', m[1]); history.replaceState(null, '', location.pathname + location.search); }
    code = sessionStorage.getItem('ttAskPreview');
  } catch (e) { /* storage is off: stay on written answers */ }
  if (code) AI = true;

  var IOS = 'https://apps.apple.com/us/app/team-thrive/id6762251288';
  var ANDROID = 'https://play.google.com/store/apps/details?id=com.teamthrive.app';
  var HOW = ['How it works', 'how-it-works.html'];
  var CONTACT = ['Contact us', 'contact.html'];
  var LINKS = {
    'how-it-works': HOW, contact: CONTACT, iphone: ['Get it for iPhone', IOS], android: ['Get it for Android', ANDROID],
    organizations: ['For organizations', 'for-organizations.html'], coaches: ['For coaches', 'for-coaches.html'],
    parents: ['For parents', 'for-parents.html'], athletes: ['For athletes', 'for-athletes.html'],
    'parental-consent': ['Parental consent', 'parental-consent.html'], privacy: ['Privacy policy', 'privacy-policy.html'],
    terms: ['Terms of Service', 'terms-of-service.html'], about: ['About us', 'about.html']
  };
  var APPS = [['Get it for iPhone', IOS], ['Get it for Android', ANDROID]];

  /* k: words and phrases that point to the answer. Phrases count for more. */
  var QA = [
    { id: 'what', q: 'What is Team Thrive?',
      k: ['what is team thrive', 'what is teamthrive', 'what is thrive', 'what is this', 'what does it do', 'what do you do', 'what does team thrive do', 'tell me about', 'who is it for', 'explain', 'overview', 'what is it', 'features', 'what can it do', 'how does it help'],
      a: 'Team Thrive is one app for youth sports clubs, coaches, parents and athletes who want team information in one place.\n\nCoaches get rosters, scheduling, messages and Coach AI. Clubs see every team together. Parents get schedules, alerts and which payments are due.',
      l: [HOW], n: ['cost', 'clubs', 'join'] },
    { id: 'cost', q: 'How much does it cost?',
      k: ['how much', 'cost', 'costs', 'price', 'prices', 'pricing', 'free', 'is it free', 'expensive', 'pay for the app', 'money', 'charge', 'charges', 'subscription', 'monthly'],
      a: 'It’s free for clubs, leagues, schools and coaches. Parents get schedules, messages and alerts for free.\n\nPaid plans are optional: $9.99 per month for one child, or $17.99 per month for two or three with Pro. A 3% fee is added when a family pays for games, competitions and tournaments in the app.',
      l: [HOW], n: ['fee', 'plans', 'cancel'] },
    { id: 'fee', q: 'What is the 3% fee?',
      k: ['3%', 'three percent', 'percent', 'fee', 'fees', 'event fee', 'tournament', 'tournaments', 'competition', 'competitions', 'tournament fee', 'transaction', 'commission', 'who pays', 'does the club pay', 'cut'],
      a: 'When a family pays for games, competitions and tournaments in the app, a 3% fee is added and the family pays it.\n\nFor a $100 tournament fee, the family pays $103 and the club gets $100.',
      n: ['cost', 'dues'] },
    { id: 'plans', q: 'What’s in the paid plans?',
      k: ['paid plan', 'paid plans', 'plan', 'plans', 'pro', 'pro plan', 'premium', 'upgrade', 'two kids', 'three kids', '2 kids', '3 kids', 'two children', 'three children', '2 children', '3 children', '9.99', '17.99', 'family plan', 'journal', 'athlete journal', 'siblings'],
      a: 'Both paid plans include Coach AI video analysis and the athlete journal.\n\n$9.99 per month covers one child. Pro is $17.99 per month and covers two or three children.',
      n: ['cancel', 'ai', 'fee'] },
    { id: 'cancel', q: 'Can I cancel anytime?',
      k: ['cancel', 'cancel my', 'cancel the', 'cancelling', 'canceling', 'cancellation', 'refund', 'refunds', 'refunded', 'money back', 'renew', 'renews', 'auto renew', 'stop my plan', 'stop paying', 'end my subscription', 'unsubscribe'],
      a: 'Yes. Cancel in the app or in your app store settings, and your plan runs to the end of the billing period.\n\nPlans renew automatically until you cancel. The current period isn’t refunded, except where the law or app store policy requires it.',
      l: [['Terms of Service', 'terms-of-service.html']], n: ['plans', 'cost'] },
    { id: 'clubs', q: 'How does it work for clubs?',
      k: ['club', 'clubs', 'league', 'leagues', 'school', 'schools', 'organization', 'organizations', 'director', 'gym', 'academy', 'several teams', 'multiple teams', 'run a club', 'manage teams', 'branding', 'logo', 'our club', 'my club', 'import', 'set up'],
      a: '1. Add your athletes and staff, or import a roster you already have.\n2. See your teams, coaches and members in one place.\n3. See who has paid and who hasn’t, and send reminders.\n\nIt’s free for clubs, leagues, schools and other organizations, and you can add your club branding.',
      l: [HOW, ['For organizations', 'for-organizations.html']], n: ['dues', 'fee', 'talk'] },
    { id: 'coaches', q: 'How does it work for coaches?',
      k: ['coach', 'coaches', 'coaching', 'roster', 'rosters', 'attendance', 'practice', 'practices', 'playbook', 'playbooks', 'i coach', 'my team', 'message the team', 'for coaches'],
      a: 'Build your roster, schedule practices, games and tournaments, message the whole team or one person, and track attendance.\n\nCoach AI breaks down game or practice video and suggests what to work on. It’s all free for coaches.',
      l: [HOW, ['For coaches', 'for-coaches.html']], n: ['ai', 'join', 'app'] },
    { id: 'parents', q: 'How does it work for parents?',
      k: ['parent', 'parents', 'mom', 'dad', 'my kid', 'my kids', 'my child', 'my children', 'my son', 'my daughter', 'family', 'families', 'calendar', 'schedule', 'schedules', 'alerts', 'for parents', 'carpool'],
      a: 'Join with the invitation link from your team, then link your children to your account.\n\nYou’ll see their events in one calendar, confirm attendance, get coach announcements and alerts when plans change, and see which payments are due.',
      l: [HOW, ['For parents', 'for-parents.html']], n: ['join', 'under13', 'cost'] },
    { id: 'athletes', q: 'Can athletes have their own profile?',
      k: ['athlete', 'athletes', 'player', 'players', 'teen', 'teens', 'teenager', 'teenagers', 'own profile', 'own account', 'highlights', 'stats', 'profile', '13', '14', '15', '16', '17', 'high school'],
      a: 'Yes, at 13 and older, with a parent’s consent. Athletes can add their position, stats and highlights, follow their schedule and use team chat.\n\nChildren under 13 can’t have their own account.',
      l: [['Parental consent', 'parental-consent.html'], ['For athletes', 'for-athletes.html']], n: ['under13', 'ai'] },
    { id: 'under13', q: 'What about kids under 13?',
      k: ['under 13', 'under thirteen', 'younger than 13', 'below 13', 'little kids', 'young kids', 'young children', 'minimum age', 'how old', 'what age', 'age', 'ages', 'consent', 'parental consent', '5 year old', '6 year old', '7 year old', '8 year old', '9 year old', '10 year old', '11 year old', '12 year old'],
      a: 'Children under 13 can’t have their own account. A parent runs their profile, or a club or coach does with the parent’s documented consent.',
      l: [['Parental consent', 'parental-consent.html']], n: ['athletes', 'privacy'] },
    { id: 'ai', q: 'What is Coach AI?',
      k: ['coach ai', 'ai', 'artificial intelligence', 'video', 'videos', 'video analysis', 'video review', 'analyze', 'analysis', 'film', 'game film', 'review my video'],
      a: 'Coach AI breaks down game or practice video and suggests what to work on.\n\nIt’s free for coaches. For families, it’s included in both paid plans, which start at $9.99 per month.',
      n: ['plans', 'coaches'] },
    { id: 'join', q: 'How do I join my team?',
      k: ['join', 'joining', 'sign up', 'signup', 'register', 'get started', 'start', 'invite', 'invitation', 'link', 'qr', 'scan', 'code', 'how do i join', 'join my team', 'create an account', 'log in', 'login'],
      a: 'Parents join with the invitation link from their team, or by scanning a code. If you don’t have one, ask your coach or club.\n\nClubs and coaches start by getting the app and adding their athletes.',
      l: APPS, n: ['parents', 'app'] },
    { id: 'app', q: 'Where do I get the app?',
      k: ['download', 'install', 'app store', 'google play', 'play store', 'iphone', 'android', 'ios', 'ipad', 'phone', 'where do i get', 'get the app', 'which phones'],
      a: 'Team Thrive is on the App Store and Google Play. iPhone needs iOS 15.1 or later.',
      l: APPS, n: ['join', 'cost'] },
    { id: 'dues', q: 'Can it track dues and waivers?',
      k: ['dues', 'waiver', 'waivers', 'collect money', 'collect payments', 'payment', 'payments', 'who has paid', 'track payments', 'reminder', 'reminders', 'invoice', 'unpaid'],
      a: 'Yes. Team Thrive tracks dues, sends automatic reminders and manages waivers. Clubs can see who has paid and who hasn’t.',
      n: ['fee', 'clubs'] },
    { id: 'sports', q: 'Which sports is it for?',
      k: ['sport', 'sports', 'what sports', 'which sports', 'any sport', 'soccer', 'football', 'hockey', 'gymnastics', 'volleyball', 'basketball', 'baseball', 'softball', 'lacrosse', 'swimming', 'tennis', 'track and field', 'cheer', 'dance', 'wrestling'],
      a: 'Any youth sport. Rosters, schedules, payments, team chat and video all work now, whatever your team plays.',
      n: ['clubs', 'coaches', 'app'] },
    { id: 'web', q: 'Is there a web version?',
      k: ['web version', 'website version', 'on a computer', 'on my computer', 'laptop', 'desktop', 'chromebook', 'windows', 'on the web', 'browser'],
      a: 'Not yet. A web version is in development. For now, Team Thrive is an app for iPhone and Android.',
      l: APPS, n: ['app', 'join'] },
    { id: 'who', q: 'Who is behind Team Thrive?',
      k: ['who made', 'who founded', 'founder', 'founders', 'ceo', 'who owns', 'who runs', 'who created', 'who built', 'who is behind', 'your team', 'the owner'],
      a: 'Aliza Avital-Caplan founded Team Thrive. She is the mother of a competitive gymnast and saw the need for change in youth sports.',
      l: [['About us', 'about.html']], n: ['what', 'talk'] },
    { id: 'privacy', q: 'Where is your privacy policy?',
      k: ['kids data', 'childs data', 'childrens data', 'data safe', 'is it safe', 'privacy', 'data', 'safe', 'safety', 'secure', 'security', 'personal information', 'privacy policy', 'sell my data', 'delete my account', 'delete my data'],
      a: 'Our Privacy Policy explains what we collect and how it’s used, and Parental Consent covers children. If you still have a question after reading them, send us a note.',
      l: [['Privacy policy', 'privacy-policy.html'], ['Parental consent', 'parental-consent.html'], CONTACT], n: ['under13'] },
    { id: 'talk', q: 'Can I talk to someone?',
      k: ['talk to someone', 'talk to a person', 'human', 'real person', 'contact', 'contact us', 'email you', 'customer support', 'get support', 'need support', 'demo', 'call', 'speak to', 'problem', 'not working', 'bug', 'broken', 'customer service', 'partner', 'partnership'],
      a: 'Yes. Send us a note on the contact page and someone from Team Thrive will read it.',
      l: [CONTACT], n: ['what', 'cost'] }
  ];
  var START = ['what', 'cost', 'clubs', 'parents', 'app'];
  var byId = {};
  QA.forEach(function (x) { byId[x.id] = x; });

  /* Everyday chat. Only used when the message isn't also a real question. */
  var TALK = [
    { id: 'bot', r: /^(so |wait |hey |hi )*(are you|is this|am i talking to|r u) (a |an )?(real|human|person|bot|robot|ai|chatbot|machine|someone)/, a: 'I’m an automated assistant, not a person. I can answer questions about Team Thrive, and the contact page reaches someone on the team.', l: [CONTACT] },
    { id: 'name', r: /^(who are you|what are you|what is your name|do you have a name)/, a: 'I’m the Team Thrive assistant. I can tell you what the app does, what it costs and how to get started.', c: 1 },
    { id: 'howareyou', r: /^((hi|hey|hello|yo) )*(there )?(how are you|how are u|how r u|how is it going|how are things|how is your day|how do you do|what is up|whats up|sup|wassup)( doing| today| going)*$/, a: 'Doing well, thanks for asking! What would you like to know about Team Thrive?', c: 1 },
    { id: 'can', r: /^((hi|hey|hello) )?(what can (you|i) (do|ask|help with)|how can you help|can you help|(i need )?help|i have (a|some) questions?|can i ask (you )?(a question|something))( me| you| me out| please)*$/, a: 'Sure! I can help with what Team Thrive does, what it costs, joining a team, and how it works for clubs, coaches, parents and athletes.', c: 1 },
    { id: 'sorry', late: 1, r: /(not helpful|didnt help|doesnt help|not what i asked|thats wrong|you are wrong|youre wrong|useless|you suck|this sucks|dumb|stupid|bad answer|i dont understand|im confused|confusing)/, a: 'Sorry about that. Try asking another way, or send us a note and someone from Team Thrive will read it.', l: [CONTACT], c: 1 },
    { id: 'hello', r: /^(hi+|hey+|hello+|helo|hiya|howdy|yo|hola|greetings|good (morning|afternoon|evening|day)|morning|afternoon|evening|happy (new year|holidays)|merry christmas)( (there|all|everyone|guys|team|thrive|team thrive|again|you|to you))*$/, a: 'Hi there! What would you like to know about Team Thrive?', c: 1 },
    { id: 'thanks', r: /^(ok |okay |great |cool |perfect |awesome |got it |no )*(thanks+|thank you|thank u|thx|ty|tysm|appreciate it|much appreciated)( (so much|a lot|very much|for (the|your) help|again|you|bye))*$/, a: 'You’re welcome! Ask me anything else about Team Thrive.' },
    { id: 'bye', r: /^(ok |okay |thanks )*(bye+|goodbye|bye bye|see you|see ya|later|good night|goodnight|have a (good|great|nice) (day|one|night|weekend))( later| you too)*$/, a: 'Bye! Come back anytime you have a question.' },
    { id: 'ok', r: /^(ok+|okay|k|cool|great|nice|awesome|perfect|got it|sounds good|good|good to know|alright|sure|yes|yeah|yep|no|nope|nah|lol|haha+|wow|interesting|test|testing)( (ok|cool|great|then|good|got it|nice))*$/, a: 'Got it. Anything else you’d like to know?', c: 1 }
  ];
  function chat(text) {
    var t = clean(text).trim();
    for (var i = 0; i < TALK.length; i++) if (TALK[i].r.test(t)) return TALK[i];
    return null;
  }

  function clean(s) {
    return ' ' + s.toLowerCase().replace(/[’']/g, '').replace(/team\s*thrive/g, 'team thrive').replace(/\b(what|who|where|how)s\b/g, '$1 is')
      .replace(/(\d+)\s*%/g, '$1 percent').replace(/[^a-z0-9.\s]/g, ' ').replace(/\.(?!\d)/g, ' ')
      .replace(/\s+/g, ' ').trim() + ' ';
  }

  /* Longer phrases beat single words; a miss returns null rather than a guess. */
  function find(text) {
    var small = chat(text);
    if (small && !small.late) return small;
    var t = clean(text), best = null, top = 0;
    var age = t.match(/ (\d{1,2}) (?:year|yr|yo)/) || t.match(/ (?:is|am|im|age|aged) (\d{1,2}) /);
    if (age && +age[1] < 13) return byId.under13;
    if (age && +age[1] < 19) return byId.athletes;
    QA.forEach(function (x) {
      var s = 0;
      x.k.forEach(function (k) {
        var c = clean(k);
        if (t.indexOf(c) > -1) { var n = c.trim().split(' ').length; s += n === 1 ? 2 : n * 2.5; }
      });
      if (s > top) { top = s; best = x; }
    });
    return best || small;
  }

  var css = '' +
  '#tt-ask,#tt-ask *{box-sizing:border-box;margin:0;padding:0;letter-spacing:normal;text-transform:none;font-family:"Instrument Sans",-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}' +
  '#tt-ask{position:fixed;right:20px;bottom:calc(20px + env(safe-area-inset-bottom,0px));z-index:9500;font-size:16px;line-height:1.5;color:#fff;cursor:auto}' +
  '#tt-ask button,#tt-ask a{cursor:pointer}' +
  '#tt-ask [hidden]{display:none!important}' +
  '#tt-ask .o{display:block;min-height:48px;padding:0 20px;border:0;border-radius:12px;background:#22D3C5;color:#06201E;font-size:16px;font-weight:600;box-shadow:0 6px 24px rgba(0,0,0,.45)}' +
  '#tt-ask .o:hover{background:#4BE0D4}' +
  '#tt-ask :focus-visible{outline:2px solid #fff;outline-offset:2px}' +
  '#tt-ask .p{position:absolute;right:0;bottom:0;width:380px;height:min(600px,calc(100vh - 110px));display:flex;flex-direction:column;background:#121214;border:1px solid #2E2E33;border-radius:16px;overflow:hidden;box-shadow:0 18px 60px rgba(0,0,0,.6)}' +
  '#tt-ask .h{display:flex;align-items:center;justify-content:space-between;padding:10px 8px 10px 18px;border-bottom:1px solid #2E2E33;flex:none}' +
  '#tt-ask .h h2{font-family:"Clash Display","Instrument Sans",sans-serif;font-size:18px;font-weight:600;line-height:1.2;color:#fff}' +
  '#tt-ask .x{width:44px;height:44px;border:0;border-radius:10px;background:transparent;color:#C9C9CF;display:grid;place-items:center}' +
  '#tt-ask .x:hover{background:#222226;color:#fff}' +
  '#tt-ask .m{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:18px;display:flex;flex-direction:column;gap:12px}' +
  '#tt-ask .b{max-width:92%;align-self:flex-start;color:#EDEDF0;white-space:pre-line;font-size:16px}' +
  '#tt-ask .u{max-width:85%;align-self:flex-end;background:#26262B;color:#fff;padding:9px 14px;border-radius:12px;overflow-wrap:anywhere;font-size:16px}' +
  '#tt-ask .l{display:flex;flex-wrap:wrap;gap:4px 18px}' +
  '#tt-ask .l a{color:#22D3C5;font-size:16px;font-weight:600;text-decoration:underline;text-underline-offset:3px;padding:8px 0}' +
  '#tt-ask .c{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:6px}' +
  '#tt-ask .c button{min-height:44px;padding:8px 14px;border:1px solid #3A3A40;border-radius:10px;background:#17171A;color:#fff;font-size:15px;text-align:left}' +
  '#tt-ask .c button:hover{border-color:#22D3C5}' +
  '#tt-ask form{display:flex;gap:8px;padding:12px;border-top:1px solid #2E2E33;flex:none}' +
  '#tt-ask input{flex:1;min-width:0;height:46px;padding:0 14px;border:1px solid #5A5A62;border-radius:10px;background:#0B0B0D;color:#fff;font-size:16px}' +
  '#tt-ask input::placeholder{color:#A5A5AD;opacity:1}' +
  '#tt-ask .s{height:46px;padding:0 18px;border:0;border-radius:10px;background:#22D3C5;color:#06201E;font-size:16px;font-weight:600}' +
  '#tt-ask .n{padding:0 14px 12px;color:#A5A5AD;font-size:13px;line-height:1.4;flex:none}' +
  '#tt-ask .w{color:#A5A5AD}' +
  '#tt-ask .s:disabled{opacity:.6;cursor:default}' +
  '@media(max-width:480px){#tt-ask{right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px))}#tt-ask .p{position:fixed;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom,0px));width:auto;height:min(600px,calc(100dvh - 90px))}}' +
  '@media print{#tt-ask{display:none}}';

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }

  var style = el('style'); style.textContent = css; document.head.appendChild(style);
  var root = el('div'); root.id = 'tt-ask';
  var open = el('button', 'o', 'Ask a question'); open.type = 'button';
  open.setAttribute('aria-expanded', 'false'); open.setAttribute('aria-controls', 'tt-ask-panel');
  var panel = el('div', 'p'); panel.id = 'tt-ask-panel'; panel.hidden = true;
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-labelledby', 'tt-ask-title');
  var head = el('div', 'h'), title = el('h2', '', code ? 'Ask Team Thrive (preview)' : 'Ask Team Thrive'); title.id = 'tt-ask-title';
  var close = el('button', 'x'); close.type = 'button'; close.setAttribute('aria-label', 'Close');
  close.innerHTML = '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15"/></svg>';
  head.appendChild(title); head.appendChild(close);
  var log = el('div', 'm'); log.setAttribute('role', 'log'); log.setAttribute('aria-live', 'polite'); log.tabIndex = 0;
  log.setAttribute('aria-label', 'Questions and answers');
  var form = el('form'), input = el('input'), send = el('button', 's', 'Ask');
  input.type = 'text'; input.maxLength = 200; input.placeholder = 'Type a question'; input.autocomplete = 'off';
  input.setAttribute('aria-label', 'Type a question'); send.type = 'submit';
  form.appendChild(input); form.appendChild(send);
  panel.appendChild(head); panel.appendChild(log); panel.appendChild(form);
  if (AI) panel.appendChild(el('p', 'n', 'Answers are written by AI and can be wrong. Please don’t share names or personal details.'));
  root.appendChild(open); root.appendChild(panel); document.body.appendChild(root);

  function chips(ids) {
    var old = log.querySelector('.c'); if (old) old.remove();
    var c = el('div', 'c');
    ids.forEach(function (id) {
      var b = el('button', '', byId[id].q); b.type = 'button';
      b.addEventListener('click', function () { ask(byId[id].q, byId[id]); input.focus({ preventScroll: true }); });
      c.appendChild(b);
    });
    log.appendChild(c);
  }
  function links(list) {
    var d = el('div', 'l');
    list.forEach(function (x) {
      var a = el('a', '', x[0]); a.href = x[1];
      if (/^https/.test(x[1])) { a.target = '_blank'; a.rel = 'noopener'; }
      d.appendChild(a);
    });
    log.appendChild(d);
  }
  var state = null, busy = false;
  function answer(text, hit) {
    if (hit) {
      log.appendChild(el('div', 'b', hit.a));
      if (hit.l) links(hit.l);
      if (hit.n) chips(hit.n); else if (hit.c) chips(START);
    } else {
      log.appendChild(el('div', 'b', 'I don’t have an answer for that one. Send us a note and someone from Team Thrive will read it, or try one of these.'));
      links([CONTACT]);
      chips(START);
    }
  }
  function ask(text, hit) {
    if (busy) return false;
    var mine = el('div', 'u', text); log.appendChild(mine);
    function top() { log.scrollTop = mine.offsetTop - log.offsetTop - 14; }
    /* Hellos and thanks don't need the AI. */
    var quick = AI && !hit && chat(text);
    if (quick && /^(hello|thanks|bye)$/.test(quick.id)) hit = quick;
    if (hit || !AI) { answer(text, hit || find(text)); top(); return true; }

    busy = true; send.disabled = true;
    var old = log.querySelector('.c'); if (old) old.remove();
    var wait = el('div', 'b w', 'Looking that up…'); log.appendChild(wait); top();
    var stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 25000);
    fetch('/api/ask', {
      method: 'POST', headers: code ? { 'Content-Type': 'application/json', 'X-Ask-Test': code } : { 'Content-Type': 'application/json' }, credentials: 'omit',
      body: JSON.stringify({ q: text, state: state }), signal: stop.signal
    }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (r) {
      if (typeof r.answer !== 'string') throw 0;
      state = r.state; wait.remove();
      log.appendChild(el('div', 'b', r.answer));
      var l = (r.links || []).filter(function (x) { return Object.prototype.hasOwnProperty.call(LINKS, x); }).map(function (x) { return LINKS[x]; });
      if (l.length) links(l);
      if (r.outcome !== 'answered') chips(START);
    }).catch(function () {
      wait.remove();
      if (code) log.appendChild(el('div', 'b w', 'Preview: the AI didn’t reply, so this is the written backup answer.'));
      answer(text, find(text));
    }).then(function () {
      clearTimeout(timer); busy = false; send.disabled = false; top();
    });
    return true;
  }
  function show() {
    panel.hidden = false; open.hidden = true; open.setAttribute('aria-expanded', 'true');
    if (!log.childNodes.length) {
      log.appendChild(el('div', 'b', 'Hi! What would you like to know? Pick a question or type your own.'));
      chips(START);
    }
    /* On phones, leave the keyboard closed so the questions stay visible. */
    if (window.matchMedia('(pointer: coarse)').matches) close.focus(); else input.focus();
  }
  function hide() { panel.hidden = true; open.hidden = false; open.setAttribute('aria-expanded', 'false'); open.focus(); }

  open.addEventListener('click', show);
  close.addEventListener('click', hide);
  root.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { e.stopPropagation(); hide(); } });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = input.value.trim(); if (!v) return;
    if (ask(v)) input.value = '';
  });
  if (code) show();
  root.ttFind = function (t) { var r = find(t); return r && r.id; };
})();
