/* Ask Team Thrive: instant answers to common questions.
   The suggested questions use written answers from the How It Works and Pricing & FAQ pages.
   With AI off, typed questions are matched to those answers in the browser and nothing is sent.
   With AI on, typed questions go to /api/ask, and the written answers are the backup. */
(function () {
  if (window.__ttAsk) return;
  window.__ttAsk = true;

  var AI = false;
  var SRC = document.currentScript ? document.currentScript.src : 'ask.js';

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
  var DEMO = ['Watch the demo', 'demo.html'];
  var LINKS = {
    'how-it-works': HOW, contact: CONTACT, iphone: ['Get it for iPhone', IOS], android: ['Get it for Android', ANDROID],
    organizations: ['For organizations', 'for-organizations.html'], coaches: ['For coaches', 'for-coaches.html'],
    parents: ['For parents', 'for-parents.html'], athletes: ['For athletes', 'for-athletes.html'],
    'parental-consent': ['Parental consent', 'parental-consent.html'], privacy: ['Privacy policy', 'privacy-policy.html'],
    terms: ['Terms of Service', 'terms-of-service.html'], about: ['About us', 'about.html'],
    demo: DEMO, 'acceptable-use': ['Acceptable use', 'acceptable-use.html']
  };
  var APPS = [['Get it for iPhone', IOS], ['Get it for Android', ANDROID]];

  /* k: words and phrases that point to the answer. Phrases count for more.
     A leading ! marks a phrase that settles it. 'hidden|secret+fee|cost' means one word from each side, in any order.
     m: extra detail shown when someone asks for more. */
  var QA = [
    { id: 'what', q: 'What is Team Thrive?',
      k: ['what can the app', 'what am i looking', '!what is team thrive', '!what+team thrive+do', '!what does it do|what does this do|what does the app do', '!what is this app|what is this for|what this is', '!tell me about+team thrive|the app|this app|your app|it', 'what is team thrive', 'what is teamthrive', 'what is thrive', 'what is this', 'what is this app', 'what does it do', 'what does the app do', 'what do you do', 'what does team thrive do', 'what does thrive do', 'who is it for', 'explain', 'overview', 'what is it', 'what exactly is', 'what this is', 'features', 'feature list', 'what can it do', 'how does it help', 'why should', 'why use', 'benefits', 'information about', 'learn more about'],
      a: 'Team Thrive is one app for youth sports clubs, coaches, parents and athletes. It replaces the separate apps, group chats and spreadsheets a team usually needs.\n\n• Rosters for every team\n• One calendar for practices, games and tournaments\n• Team messages that show who has read them\n• Dues, payments and waivers\n• Attendance\n• Coach AI, which reviews game and practice video\n\nIt’s free for clubs and coaches, and works for any sport.',
      m: 'Everyone uses the same app and sees what applies to them.\n\n• Clubs see every team, who has paid, and reports on attendance and payments.\n• Coaches run rosters, events, messages and attendance.\n• Parents see all their children’s events, messages and payments.\n• Athletes 13 and older can have their own profile with a parent’s consent.',
      l: [HOW, DEMO], n: ['cost', 'clubs', 'coaches', 'parents'] },
    { id: 'cost', q: 'How much does it cost?',
      k: ['how much', 'cost', 'costs', 'price', 'prices', 'pricing', 'free', 'is it free', 'expensive', 'cheap', 'afford', 'pay for the app', 'have to pay', 'money', 'charge', 'charges', 'charged', 'subscription', 'monthly', 'hidden fees', 'free trial', 'trial'],
      a: 'It’s free to download, and most people never pay:\n\n• Clubs, leagues, schools and organizations: free, with no subscription\n• Coaches: free, including Coach AI\n• Parents: free for schedules, messages and alerts\n\nFamilies can add a paid plan: $9.99 per month for one child, or $17.99 per month for two or three children, with a free trial.\n\nA 3% fee is added when a family pays for games, competitions and tournaments in the app.',
      m: 'The paid plans add Coach AI video analysis and the athlete journal. Nobody has to buy one to join a team, see the schedule or get messages. You can also pay by the year: $99.99 for one child, or $179.99 for two or three.\n\nPlans renew automatically until you cancel, and prices may not include tax. On the 3% fee: for a $100 tournament, the family pays $103 and the club gets $100.',
      l: [HOW], n: ['fee', 'plans', 'cancel'] },
    { id: 'fee', q: 'What is the 3% fee?',
      k: ['!club+pay+fee|the fee|3 percent', '!what percent|percentage', '!take from|take+tournament|tournaments', '!commission|transaction fee', '!3 percent+fee|what|why', '!fee+tournament|tournaments|event|events', '!who pays+fee', '3%', 'three percent', 'percent', 'fee', 'fees', 'event fee', 'tournament cost', 'pay for a tournament', 'pay for tournaments', 'competition fees', 'tournament fee', 'transaction', 'commission', 'who pays', 'does the club pay', 'what do i pay', 'what do we pay', 'cut', 'take a cut', 'processing'],
      a: 'When a family pays for games, competitions and tournaments in the app, a 3% fee is added and the family pays it.\n\nFor a $100 tournament fee, the family pays $103 and the club gets the full $100. The club doesn’t pay a subscription.',
      n: ['cost', 'payout', 'dues'] },
    { id: 'plans', q: 'What’s in the paid plans?',
      k: ['!get+paid plan|premium|pro|elite', '!get for 17.99|get for 9.99', '!what|about+pro|elite|premium|paid plans', 'paid plan', 'paid plans', 'plan', 'plans', 'pro', 'pro plan', 'elite', 'elite plan', 'yearly', 'annual', 'annually', 'pay annually', 'per year', 'premium', 'upgrade', 'two kids', 'three kids', '2 kids', '3 kids', 'two children', 'three children', '2 children', '3 children', '9.99', '17.99', 'family plan', 'journal', 'athlete journal', 'siblings', 'twins', 'triplets', 'subscriptions', 'two subscriptions', 'do i need a paid plan'],
      a: 'Both paid plans add two things for families: Coach AI video analysis, for athletes 13 and older, and the athlete journal.\n\n• Pro covers one child: $9.99 per month or $99.99 per year\n• Elite covers two or three children: $17.99 per month or $179.99 per year\n\nThere’s a free trial, and the app shows how long it lasts before you subscribe. The plans are optional. Schedules, messages and alerts stay free, and coaches get Coach AI at no cost.',
      n: ['ai', 'cancel', 'cost'] },
    { id: 'cancel', q: 'Can I cancel anytime?',
      k: ['!cancel+subscription|plan|anytime|how|want', '!end|stop+plan|subscription|paying', '!contract', '!renew', 'cancel', 'cancel my', 'cancel the', 'cancelling', 'canceling', 'cancellation', 'refund', 'refunds', 'refunded', 'money back', 'renew', 'renews', 'auto renew', 'stop my plan', 'stop paying', 'end my subscription', 'unsubscribe', 'locked in', 'contract', 'commitment'],
      a: 'There’s no long-term commitment. Cancel in the app, or in your App Store or Google Play subscription settings.\n\nYour plan keeps working until the end of the billing period you’ve paid for. That period isn’t refunded, except where the law or app store policy requires it. Plans renew automatically until you cancel.',
      l: [['Terms of Service', 'terms-of-service.html']], n: ['plans', 'cost'] },
    { id: 'clubs', q: 'How does it work for clubs?',
      k: ['!have+teams', '!club+get|benefit|help', '!work|works+for clubs', 'club', 'clubs', 'league', 'leagues', 'school', 'schools', 'organization', 'organizations', 'director', 'directors', 'gym', 'academy', 'several teams', 'multiple teams', 'many teams', 'run a club', 'run a gym', 'manage teams', 'branding', 'logo', 'our club', 'my club', 'my gym', 'club owner', 'i run a', 'i own a', 'we run a', 'we are a', 'reports'],
      a: 'You run every team from one place:\n\n• See all your teams, coaches and members in one overview\n• Build rosters, or import ones you already have\n• See who has paid and who hasn’t, and send reminders\n• Manage waivers\n• See attendance and payment reports across teams\n• Add your club branding\n\nIt’s free for clubs, leagues, schools and other organizations.',
      m: 'To get started:\n\n1. Create your club and add your teams and coaches.\n2. Build or import your rosters.\n3. Share one invitation link so parents can join.\n4. Add the season’s events.\n5. Connect your club’s Stripe account so payments go to you.\n\nTeam Thrive can also set up your teams and rosters for you. Ask through the contact page.',
      l: [['For organizations', 'for-organizations.html'], DEMO], n: ['start', 'payout', 'dues', 'fee'] },
    { id: 'start', q: 'How do we get our club started?',
      k: ['!get+started+we|our|club|team', '!start+club|team+how|want|new', '!sign+club|team|gym|league+up', '!our|my+club|gym|league+join', '!first step', '!start using', '!create|make|set up+team|club', 'get our club started', 'get my club started', 'set up my club', 'set up our club', 'set up a club', 'set up my team', 'set up a team', 'create a team', 'create a club', 'make a team', 'set up', 'set it up', 'set this up', 'setup', 'onboarding', 'onboard', 'how do we start', 'how do clubs start', 'add my team', 'import', 'import roster', 'import our roster', 'switch from', 'switching', 'move from', 'transfer', 'migrate', 'how long does it take', 'hard to set up', 'easy to use', 'training', 'help us set up', 'pilot'],
      a: '1. Get the app and create your club or team.\n2. Add your coaches and athletes, or import a roster you already have.\n3. Share one invitation link so parents can join.\n4. Add practices, games and tournaments.\n5. Connect your club’s Stripe account if you want to collect payments.\n\nWould you rather not do it yourself? Team Thrive can set up your teams and rosters for you. Just ask on the contact page.',
      l: [CONTACT, DEMO], n: ['clubs', 'payout', 'app'] },
    { id: 'payout', q: 'How does our club get paid?',
      k: ['!pay by|pay with+credit card|card|debit card', '!parents+credit card', '!collect+fees|money|payments|payment|dues', '!club+get|gets+money|paid', '!set up+payments|payment|stripe', '!stripe', '!bank account', '!where+money+go', 'stripe', 'get paid', 'gets paid', 'payout', 'payouts', 'bank', 'bank account', 'collect payments', 'collect money', 'collect fees', 'accept payments', 'take payments', 'credit card', 'credit cards', 'debit card', 'apple pay', 'venmo', 'where does the money go', 'pay in the app', 'pay online', 'safe to pay'],
      a: 'Payments run through Stripe. Your club connects its own Stripe account once, then families pay in the app and the money goes straight to the club.\n\nWhen a family pays for games, competitions and tournaments, a 3% fee is added and the family pays it. For a $100 tournament fee, the club gets the full $100.',
      l: [CONTACT], n: ['dues', 'fee', 'clubs'] },
    { id: 'dues', q: 'Can it track dues and waivers?',
      k: ['!what i owe', '!see+owe|due|unpaid|paid', '!who|hasnt|havent|see+paid|owes|owe|pay', '!remind|reminder|reminders+pay|payment|parents', '!waiver|waivers', '!track+dues|payments', 'dues', 'waiver', 'waivers', 'payment', 'payments', 'who has paid', 'who paid', 'who owes', 'owe', 'owes', 'track payments', 'invoice', 'invoices', 'unpaid', 'late payments', 'payment reminders', 'sign a waiver', 'forms', 'paperwork'],
      a: 'Dues and waivers are both handled in the app.\n\n• Clubs see who has paid and who hasn’t, across every team\n• Reminders go out automatically\n• Waivers are managed in the app too\n• Parents see what’s due, what’s been paid, and for which team',
      n: ['payout', 'fee', 'clubs'] },
    { id: 'coaches', q: 'How does it work for coaches?',
      k: ['!coach|coaches+get|do|features|benefits+what', '!work|works+for coaches', 'coach', 'coaches', 'coaching', 'roster', 'rosters', 'i coach', 'my team', 'for coaches', 'team manager', 'volunteer coach'],
      a: 'You can run your whole team from your phone:\n\n• Build a roster, or import athletes from another team\n• Schedule practices, games and tournaments, and everyone gets notified\n• Message the whole team or one person, and see who has read it\n• Share videos and playbooks\n• Track attendance\n• Use Coach AI to review video\n\nIt’s all free for coaches.',
      m: 'A few more details:\n\n• Each athlete’s profile keeps their attendance history, payment status and your notes.\n• Journey shows an athlete’s history with every team, with season statistics.\n• The calendar can be filtered by team, type or date.\n• Assistant coaches can have their own access.',
      l: [['For coaches', 'for-coaches.html'], HOW], n: ['ai', 'messages', 'schedule', 'attendance'] },
    { id: 'assistant', q: 'Can assistant coaches have access?',
      k: ['!manager|assistant|assistants|other coaches+access|see|add|join', '!add+coach|staff|coaches|manager', '!more than one coach|two coaches|multiple coaches', 'assistant coach', 'assistant coaches', 'co coach', 'other coaches', 'add a coach', 'add coaches', 'add staff', 'staff', 'more than one coach', 'multiple coaches', 'permissions', 'admin access'],
      a: 'You can add staff to a team, and assistant coaches get their own access. Clubs can see all their coaches in one overview.',
      n: ['coaches', 'clubs'] },
    { id: 'messages', q: 'How does team messaging work?',
      k: ['!players|athletes|kids|parents|coaches+chat', '!can+chat|message', '!parents|players|kids|athletes+talk|chat+each other|together', '!who+read+message|messages', '!message|text+whole|entire|team|everyone', '!group chat+have|has|is there', 'message', 'messages', 'messaging', 'chat', 'chats', 'group chat', 'text', 'texts', 'texting', 'read receipts', 'who has read', 'who read', 'announcement', 'announcements', 'communicate', 'communication', 'dm', 'message the team', 'message parents', 'contact the coach', 'talk to the coach', 'message my coach', 'whatsapp', 'email the team'],
      a: 'Coaches can message the whole team or one person, and share videos, playbooks and announcements. Read receipts show who has seen each message.\n\nParents get announcements straight from coaches and have parent group chats. Athletes with their own profile can use team chat.',
      n: ['safety', 'schedule', 'coaches'] },
    { id: 'schedule', q: 'How do schedules and alerts work?',
      k: ['!where|how+see|find|check+events|schedule|calendar|games', '!rained|rain|rainout', '!practice|game|schedule+changes|moved|change', '!have+calendar', '!how do schedules|how does the schedule', 'calendar', 'schedule', 'schedules', 'scheduling', 'event', 'events', 'alert', 'alerts', 'notification', 'notifications', 'notify', 'notified', 'reminder', 'reminders', 'rsvp', 'practice', 'practices', 'practice times', 'game time', 'games', 'meets', 'change the time', 'plans change', 'rain', 'cancelled practice', 'practice is cancelled', 'canceled practice', 'practice gets cancelled', 'game is cancelled', 'rescheduled'],
      a: 'Coaches add practices, games and tournaments with the time, place and notes. Athletes and parents are notified, and get an alert when plans change.\n\nParents see every child’s events in one calendar, open an event for the details, and confirm attendance.',
      n: ['attendance', 'messages', 'parents'] },
    { id: 'attendance', q: 'Can I track attendance?',
      k: ['!cant make it|wont make it|not coming|we arent coming|arent coming', '!tell the coach|let the coach know+cant|wont|sick|late|absent|miss', '!rsvp', '!cant make|wont make|not coming|not going|cant come|cant go|will miss|missing practice', '!who+coming|showed|attending', '!attendance|absent', 'attendance', 'who is coming', 'who is going', 'who showed up', 'absent', 'absence', 'absences', 'missed practice', 'take attendance', 'track attendance', 'confirm attendance'],
      a: 'Families confirm whether they’ll be there, and coaches track attendance for each event. Every athlete’s profile keeps their attendance history, and clubs can see attendance reports across teams.',
      n: ['schedule', 'coaches', 'clubs'] },
    { id: 'parents', q: 'How does it work for parents?',
      k: ['!parent|mom|dad+get|do|see|features+what', '!work|works+for parents', '!link|add|connect+my+kid|child|son|daughter|kids|children', 'parent', 'parents', 'mom', 'dad', 'mother', 'father', 'guardian', 'grandparent', 'my kid', 'my kids', 'my child', 'my children', 'my son', 'my daughter', 'family', 'families', 'for parents', 'more than one child', 'multiple kids', 'different teams'],
      a: 'Join with the invitation link from your team, then link your children to your account. After that you can:\n\n• See all your children’s events in one calendar, even on different teams\n• Confirm attendance\n• Get coach announcements, and alerts when plans change\n• Use parent group chats\n• See what’s due and what’s been paid\n\nAll of that is free.',
      m: 'If you want video analysis and an athlete journal for your child, paid plans are $9.99 per month for one child or $17.99 per month for two or three.\n\nFor a child under 13, you run their profile. At 13 and older they can have their own, once you consent.',
      l: [['For parents', 'for-parents.html'], HOW], n: ['join', 'under13', 'plans', 'safety'] },
    { id: 'athletes', q: 'Can athletes have their own profile?',
      k: ['!athletes|players|teenagers|teenager|teens|kids+own account|own profile|own login|a profile|their own', '!what can+athletes|players|teens|kids+do', 'athlete', 'athletes', 'player', 'players', 'teen', 'teens', 'teenager', 'teenagers', 'own profile', 'own account', 'highlights', 'stats', 'statistics', 'profile', 'high school', 'for athletes'],
      a: 'Athletes can have their own profile at 13 and older, with a parent’s consent. They can:\n\n• Add their position, stats and highlights\n• See practices, games and tournaments, with reminders\n• Confirm whether they’ll be there\n• Use team chat with teammates and coaches\n\nA paid plan adds Coach AI video review and an athlete journal. Children under 13 can’t have their own account.',
      l: [['For athletes', 'for-athletes.html'], ['Parental consent', 'parental-consent.html']], n: ['under13', 'ai', 'recruit'] },
    { id: 'under13', q: 'What about kids under 13?',
      k: ['!12|11|10|9|8|7|6|5+year old|years old', '!under 13', '!minimum age|age limit|how old+have|need|must', 'under 13', 'under thirteen', 'younger than 13', 'below 13', 'little kids', 'young kids', 'young children', 'minimum age', 'how old', 'what age', 'age', 'ages', 'age limit', 'consent', 'parental consent', 'parent permission', '5 year old', '6 year old', '7 year old', '8 year old', '9 year old', '10 year old', '11 year old', '12 year old'],
      a: 'Children under 13 can’t have their own account, but they can still be on a team in Team Thrive. A parent runs their profile, or a club or coach does with the parent’s documented consent.\n\nAt 13 and older, athletes can have their own profile once a parent consents.',
      l: [['Parental consent', 'parental-consent.html']], n: ['parents', 'safety', 'athletes'] },
    { id: 'ai', q: 'What is Coach AI?',
      k: ['!work+ai+baseball|soccer|gymnastics|hockey|basketball|sport|sports', '!about+ai|coach ai', '!get+ai+free', '!analyze|analyse|review+video|film|footage', '!what is coach ai', '!feedback+swing|routine|form|technique|my', 'coach ai', 'ai', 'artificial intelligence', 'video', 'videos', 'video analysis', 'video review', 'analyze', 'analysis', 'analyse', 'film', 'game film', 'review my video', 'review video', 'upload video', 'upload a video', 'footage', 'film room', 'feedback on my'],
      a: 'Coach AI reviews game or practice video. Upload a clip, and it breaks down the video and suggests what to work on. Phone footage is fine. It’s only for athletes 13 and older.\n\n• Coaches: free\n• Families: included in both paid plans, from $9.99 per month. Parents get an AI tab where they can upload their athlete’s video and ask questions in a chat',
      m: 'It works for games and practices. I don’t have a list of which sports it covers, so ask through the contact page. It’s a tool to help with training, so it doesn’t replace a coach, and it can’t give medical advice about an injury.',
      n: ['plans', 'coaches', 'athletes'] },
    { id: 'journey', q: 'What is Journey?',
      k: ['!season statistics|season stats|last season|past seasons', '!past|last|previous+season|seasons|teams', '!progress+over|years|time|track', '!journey', '!history+teams|athlete|team', 'journey', 'athlete journey', 'history', 'team history', 'past teams', 'past seasons', 'last season', 'season stats', 'season statistics', 'kids stats', 'childs stats', 'stats from last season', 'track progress', 'progress over time'],
      a: 'Journey is an athlete’s history with every team they’ve been on, with statistics for each season. It’s in the app now, so their record stays in one place as they change teams.\n\nCoaches can also keep notes on their athletes.',
      n: ['athletes', 'ai', 'coaches'] },
    { id: 'join', q: 'How do I join my team?',
      k: ['how do i get in', 'sign me up', '!how+sign up|make an account|create an account|register', '!coach|club|team+told|sent|says+link|download|join|install', '!got+invite|invitation', 'join', 'joining', 'sign up', 'signup', 'sign my', 'register', 'get started', 'start', 'invite', 'invitation', 'link', 'qr', 'qr code', 'scan', 'code', 'how do i join', 'join my team', 'join a team', 'create an account', 'make an account', 'log in', 'login', 'lost my link', 'did not get an invite'],
      a: '1. Get the app on your iPhone or Android phone.\n2. Open the invitation link from your team, or scan their code.\n3. Link your children to your account.\n\nNo link? Ask your coach or club to send it again. If your team isn’t on Team Thrive yet, a coach or club can start for free.',
      l: APPS, n: ['parents', 'start', 'app'] },
    { id: 'app', q: 'Where do I get the app?',
      k: ['!link+app|download', '!download link', '!app+called|name', '!where+download|get+it|app', '!on the app store|on google play', 'download', 'install', 'app store', 'google play', 'play store', 'iphone', 'android', 'ios', 'ipad', 'samsung', 'phone', 'phones', 'where do i get', 'where can i get', 'get the app', 'which phones'],
      a: 'Team Thrive is on the App Store and Google Play, and it’s free to download. iPhone needs iOS 16.4 or later.\n\nOnce you have it, use your team’s invitation link to join, or create your own team or club.',
      l: APPS, n: ['join', 'start', 'web'] },
    { id: 'web', q: 'Is there a web version?',
      k: ['!computer|laptop|desktop|chromebook|browser|website version|web version|mac', 'web version', 'website version', 'on a computer', 'on my computer', 'laptop', 'desktop', 'chromebook', 'windows', 'mac', 'on the web', 'browser'],
      a: 'Not yet. A web version is in development, so a coach will be able to set up a whole season on a computer. For now, Team Thrive is an app for iPhone and Android.',
      l: APPS, n: ['soon', 'app'] },
    { id: 'soon', q: 'What’s coming next?',
      k: ['!when is|when will|when are+coming|ready|released|available|out', '!what+working on', '!updates+coming|soon|new', '!when+web version|soccer version', '!new features|new stuff|new+planned|coming', 'coming soon', 'coming next', 'roadmap', 'new features', 'future', 'in development', 'planned', 'next version', 'upcoming', 'when will'],
      a: 'These are in development, not available yet:\n\n• A web version for setting up a season on a computer\n• Taking a photo of a printed schedule to add it to the calendar\n• Soccer-specific tools, on top of what soccer clubs already use today\n\nI don’t have release dates. Clubs can ask about a pilot on the contact page.',
      l: [CONTACT], n: ['web', 'what'] },
    { id: 'sports', q: 'Which sports is it for?',
      k: ['sport', 'sports', 'what sports', 'which sports', 'any sport', 'soccer', 'football', 'hockey', 'gymnastics', 'volleyball', 'basketball', 'baseball', 'softball', 'lacrosse', 'swim', 'swimming', 'tennis', 'golf', 'rugby', 'track and field', 'cheer', 'cheerleading', 'dance', 'wrestling', 'martial arts', 'karate'],
      a: 'Any youth sport. Rosters, schedules, payments, team chat and video all work the same way whatever your team plays, and it works for solo sports like gymnastics as well as team sports.\n\nIf your children play different sports, you can see all their events in one calendar.',
      n: ['clubs', 'coaches', 'ai'] },
    { id: 'recruit', q: 'Does it help with college recruiting?',
      k: ['!scholarship|scholarships|recruited|recruiting|recruiters|recruiter|scouts|d1', '!college coaches|colleges', 'college', 'colleges', 'recruit', 'recruiting', 'recruited', 'recruiter', 'recruiters', 'recruitment', 'scout', 'scouts', 'scouted', 'scholarship', 'scholarships', 'get noticed', 'discovered', 'd1', 'ncaa', 'nil'],
      a: 'Athletes 13 and older can build a profile with their position, stats and highlights to help coaches see what they can do.\n\nFor anyone under 18, recruiting visibility is off unless a parent turns it on, and a parent can turn it off again anytime. Team Thrive isn’t a recruiter and can’t promise a roster spot or scholarship.',
      l: [['For athletes', 'for-athletes.html']], n: ['athletes', 'ai', 'safety'] },
    { id: 'safety', q: 'How are kids kept safe?',
      k: ['!keep|kept|keeping+kids|children|child+safe', '!keep|protect+kids|children|child|kid+safe|how', '!check|background|vet|vetted|screen+coaches|coach|checked|check', '!profile+public|private|visible', '!find|contact|message+my kid|my child|kids+strangers|anyone|random|adults|people', '!strangers|predators|predator|safesport', 'safe', 'safety', 'is it safe', 'safe for kids', 'keep kids safe', 'who can see', 'who sees', 'see my child', 'see my kid', 'see my kids', 'strangers', 'predator', 'predators', 'safesport', 'public profile', 'is my child visible', 'photos', 'photos of my', 'pictures', 'pictures of my', 'can coaches message', 'can adults message', 'message my child', 'message my kid', 'message kids', 'text my kid', 'background check', 'background checks'],
      a: '• Children under 13 can’t have their own account\n• Athletes 13 and older need a parent’s consent\n• Recruiting visibility is off for anyone under 18 unless a parent turns it on\n• Adults may only contact young athletes for team-related reasons\n• Personal information is never sold\n\nTeam Thrive doesn’t run background checks on coaches. Clubs are responsible for that. To report a concern, use the contact page, and call 911 if someone is in danger.',
      l: [['Acceptable use', 'acceptable-use.html'], CONTACT], n: ['privacy', 'under13'] },
    { id: 'privacy', q: 'What do you do with our information?',
      k: ['!do+with+data|information|info', '!sell|share|sold|give+information|data|info', '!information|info|data+private', '!ads|ad+show|have|there|kids', 'kids data', 'childs data', 'childrens data', 'data safe', 'privacy', 'data', 'secure', 'security', 'hacked', 'encrypted', 'personal information', 'my information', 'our information', 'privacy policy', 'sell my data', 'sell data', 'coppa', 'gdpr', 'share my data', 'ads', 'advertising'],
      a: 'Personal information is used to run the app, and shared with your club and coaches so they can manage the team. It’s never sold, and children’s information isn’t used for targeted ads.\n\nA parent can ask to see, correct or delete their child’s information at any time. No app can promise perfect security, and the Privacy Policy explains how information is protected.',
      l: [['Privacy policy', 'privacy-policy.html'], ['Parental consent', 'parental-consent.html']], n: ['delete', 'safety'] },
    { id: 'delete', q: 'How do I delete an account?',
      k: ['!leave+a team|the team|my team+how|can', '!delete|remove|close|erase+account|data|profile|kid|everything|info', 'delete', 'delete my account', 'delete account', 'delete my data', 'delete the account', 'remove my account', 'remove my child', 'remove my kid', 'close my account', 'erase', 'delete my childs', 'delete my information', 'leave a team', 'leave the team'],
      a: 'You can ask for your account, or your child’s information, to be deleted at any time. Use the controls in the app, or send a request through the contact page. You may be asked to confirm who you are first.\n\nIf you have a paid plan, cancel it in your app store settings too, so it doesn’t renew.',
      l: [CONTACT, ['Privacy policy', 'privacy-policy.html']], n: ['cancel', 'privacy'] },
    { id: 'demo', q: 'Can I see a demo?',
      k: ['!video+watch|see', '!see+looks like|look like', '!walk me|walk us|walk+through', '!call|meeting+see it|show|demo', '!demo', '!screenshots', '!show me+works|app|it', 'demo', 'see a demo', 'watch', 'demo video', 'walkthrough', 'walk through', 'show me', 'see it in action', 'screenshots', 'what does it look like', 'book a call', 'schedule a call', 'presentation', 'try it'],
      a: 'There’s a three-minute video showing how a club sets up teams, invites families, runs a season and gets paid.\n\nWant to see it with your own teams? I can help you book a call or a demo.',
      l: [DEMO], n: ['book', 'start', 'cost'] },
    { id: 'book', q: 'Book a call or demo', k: [], a: 'I can help you book a call or a demo. It takes three quick taps.', l: [['Book on the contact page', 'contact.html?book=demo']], n: ['what', 'cost'] },
    { id: 'compare', q: 'How is it different from other apps?',
      k: ['!other apps|similar apps', 'teamsnap', 'gamechanger', 'game changer', 'sportsengine', 'sports engine', 'heja', 'spond', 'teamapp', 'leagueapps', 'playmetrics', 'byga', 'hudl', 'groupme', 'band app', 'different from', 'difference between', 'compare', 'compared', 'comparison', 'better than', 'vs', 'versus', 'other apps', 'alternative', 'competitors'],
      a: 'I can’t compare it with other apps feature by feature, but here’s what Team Thrive puts in one place:\n\n• Rosters, scheduling and attendance\n• Messages with read receipts\n• Dues, payments and waivers\n• AI video review\n\nIt’s free for clubs and coaches with no subscription. The easiest way to compare is to watch the demo or try it with one team.',
      l: [DEMO, CONTACT], n: ['cost', 'start', 'ai'] },
    /* ---- Trust and money ---- */
    { id: 'legit', q: 'Is Team Thrive legit?',
      k: ['real company', '!safe+download', 'rip+off', '!thinks+scam|fake', '!scam', '!legit', 'scam', 'scams', 'scammer', 'scammers', 'legit', 'legitimate', 'fraud', 'fake', 'rip off', 'ripoff', 'sketchy', 'shady', 'sus', 'trustworthy', 'real company', 'real app', 'real business', 'can|should|do+trust', 'is|this+real', 'phishing', 'too good to be true', 'reputable', 'reliable', 'safe+download|install', 'get|be+scammed', 'virus', 'malware', 'spyware', 'credible', 'verified company'],
      a: 'It’s a real app from a real company. Team Thrive is made by TeamThrive LLC in New York, and it’s on both the App Store and Google Play.\n\nYou can check for yourself:\n\n• It’s free to download, so you can look around before paying for anything\n• Family plans are billed by Apple or Google, so you can cancel there\n• Club payments run through Stripe\n• The About page shows who runs it\n\nIf a message claiming to be from Team Thrive looks wrong, don’t pay or share a password. Ask through the contact page first.',
      l: [['About us', 'about.html'], CONTACT], n: ['hidden', 'who', 'reviews', 'privacy'] },
    { id: 'hidden', q: 'Are there any hidden fees?',
      k: ['!is there+sign up fee|registration fee|joining fee', '!anything+else+pay', '!sign up+fee', '!sign up fee', '!setup fee', 'anything else+pay|cost', '!any|other|extra+fees', 'hidden fees', 'hidden fee', 'hidden|secret|surprise|sneaky+fee|cost|charge|price', 'hidden', 'extra|additional|other+fee|cost|charge', 'any|other+catch', 'what is the catch', 'is there a catch', 'the catch', 'fine print', 'setup|sign|startup|activation+fee', 'setup cost', 'what+else+pay', 'all+costs|fees|charges', 'every+fee|cost|charge', 'surprise bill', 'surprises'],
      a: 'These are the only things Team Thrive charges for:\n\n• An optional family plan: $9.99 per month for one child, or $17.99 per month for two or three\n• A 3% fee when a family pays for games, competitions and tournaments in the app\n\nClubs and coaches don’t pay a subscription. Plan prices may not include tax, and your club sets its own dues, which are separate.',
      l: [HOW], n: ['cost', 'fee', 'trial', 'cancel'] },
    { id: 'whyfree', q: 'How does Team Thrive make money?',
      k: ['!make money', '!why is it free', '!why+free', '!really|actually|truly+free', '!you|guys+get|getting+paid', '!how+you+make+money', 'how+make+money', 'how+makes+money', 'why+free', 'business model', 'how+you+profit', 'how can it be free', 'how is it free', 'how+afford+free', 'why+free+clubs', 'what do you get out of', 'how+earn', 'revenue model', 'how are you paid', 'how do you get paid', 'really free', 'actually free', 'truly free', 'free forever', 'stay free', 'always+free', 'start charging', 'going to charge', 'free+later', 'free+long'],
      a: 'Team Thrive earns money two ways: optional family plans, and the 3% fee families pay on games, competitions and tournaments. That’s why clubs and coaches can use it free.\n\nTeam Thrive doesn’t sell personal information. If a plan’s price ever changes, you get notice first and can cancel before it applies.',
      n: ['hidden', 'cost', 'privacy'] },
    { id: 'clubpay', q: 'Do clubs or coaches pay anything?',
      k: ['!clubs|club|gym|school|league|organization|organizations|coaches|coach+pay|cost|charge|price|free', 'do|does|will|would|must|should+club|clubs|gym|school|league|coach|coaches|organization|team+pay|charged|billed|cost', 'free+coaches|coach', 'free+clubs|club', 'free+schools|school', 'free+gym|gyms', 'free+league|leagues', 'cost+club|clubs|coach|coaches|gym|school|league|organization|teams', 'price+club|clubs|gym|league|school|teams', 'charge+club|clubs|coach|coaches', 'per+team|player|athlete+cost|price|charge|fee', 'free+my|our+team'],
      a: 'Team Thrive is free for clubs, leagues, schools and coaches, with no subscription. Coaches get Coach AI free too.\n\nWhen families pay for games, competitions and tournaments in the app, they cover the 3% fee. For a $100 tournament fee, the family pays $103 and the club gets the full $100.',
      n: ['clubs', 'whyfree', 'start'] },
    { id: 'parentpay', q: 'Do parents have to pay?',
      k: ['!parents|families|family+pay|free|subscribe|charge', 'parent|parents|family|families|mom|dad+have|need|must|required|forced|does|do+pay', 'free+parents|parent|families|family', 'cost+parents|parent|family|families', 'charge+parents|parent|families', 'i|we+have+pay', 'required+pay|buy|subscribe', 'without paying', 'use+free', 'need+subscription|subscribe', 'have to subscribe', 'have to buy', 'forced to pay', 'why+have|should|do+i+pay'],
      a: 'Parents get schedules, messages and alerts for free.\n\nTwo things are optional or depend on your team:\n\n• A family plan from $9.99 per month, if you want Coach AI video analysis and the athlete journal\n• A 3% fee when you pay for a game, competition or tournament in the app\n\nYour club’s own dues are set by the club, not Team Thrive.',
      n: ['plans', 'fee', 'trial'] },
    { id: 'trial', q: 'Is there a free trial?',
      k: ['!after|end|ends|over+trial', '!test|try+before', 'trial', 'free trial', 'trial', 'trial period', 'try+before+buy|pay', 'try+free', 'test+before+buy|pay', 'trial+end|ends|over', 'how long+trial', 'forget+cancel+trial', 'free+week|month|days', 'sample'],
      a: 'The family plans, Pro and Elite, come with a free trial. The app shows how long it lasts and the price before you subscribe.\n\nPlans renew automatically, so if you don’t want to keep it, cancel before the trial ends. The free parts, like schedules and messages, keep working either way.',
      n: ['plans', 'cancel', 'cost'] },
    { id: 'yearly', q: 'Is there a yearly plan?',
      k: ['!per year', '!annual|annually|yearly', '!whole year', '!by the year', 'yearly', 'annual', 'annually', 'per year', 'a year', 'by the year', 'yearly plan', 'annual plan', 'pay+year', 'whole year', 'monthly or yearly', 'cheaper+year', 'save+year', '99.99', '179.99', '12 months'],
      a: 'You can pay yearly, and it costs less than paying monthly:\n\n• Pro, one child: $99.99 per year\n• Elite, two or three children: $179.99 per year\n\nThat’s about the price of 10 months. Both come with a free trial and renew automatically until you cancel.',
      n: ['plans', 'trial', 'cancel'] },
    { id: 'refund', q: 'Can I get a refund?',
      k: ['!refund|refunds|refunded', '!money back', '!dispute+charge', 'refund', 'refunds', 'refunded', 'money back', 'my money back', 'get+money+back', 'reimburse', 'reimbursed', 'chargeback', 'dispute+charge', 'return my money'],
      a: 'It depends what you paid for:\n\n• Family plan: Apple or Google handles billing and refunds, so ask through your App Store or Google Play account. If you cancel, the current period isn’t refunded unless the law or store policy requires it.\n• Club dues or a tournament: that money goes to your club, so ask them first.\n\nIf something still looks wrong, send a note through the contact page.',
      l: [CONTACT], n: ['cancel', 'wrongcharge', 'plans'] },
    { id: 'wrongcharge', q: 'I was charged by mistake',
      k: ['!billed+after', '!why+you+charge|charged', '!amount+wrong', '!wrong+bill|charge|amount', '!charged|billed+twice|mistake|after|still', 'charged twice', 'double charged', 'charged me twice', 'billed twice', 'wrong amount', 'charged+wrong', 'charged+mistake', 'charged+accident', 'didnt+authorize', 'unauthorized+charge', 'charged+after+cancel', 'still+charged|charging|billed', 'why+was|am|did+charged', 'why+charge+me', 'you charged me', 'dont recognize+charge', 'charge+recognize', 'overcharged', 'took+money', 'charged+card', 'unknown charge', 'weird charge', 'accidentally+bought|subscribed|paid'],
      a: 'Sorry about that. Here’s who can fix it:\n\n• A family plan: check the subscriptions in your App Store or Google Play account. Apple and Google handle those bills and refunds.\n• Dues or a tournament: contact your club, since that money goes to them.\n\nStill stuck? Send a note through the contact page with the date and amount. Don’t include your card number.',
      l: [CONTACT], n: ['refund', 'cancel'] },
    { id: 'pricey', q: 'Is it worth paying for?',
      k: ['!worth+paying|money|price|it', '!too expensive', 'too expensive', 'too much money', 'cant afford', 'cannot afford', 'worth+money|it|price|paying|cost', 'worth it', 'overpriced', 'why+so+expensive', 'pricey', 'cheaper', 'why should i pay', 'why would i pay', 'why pay', 'steep', 'tight budget', 'on a budget', 'low income', 'financial aid', 'financial help', 'not paying for'],
      a: 'You may not need to pay at all. Schedules, messages and alerts are free for parents, and everything is free for clubs and coaches.\n\nA paid plan makes sense if you want AI feedback on your child’s videos and an athlete journal. There’s a free trial, so you can see whether you’d use it. Paying yearly works out cheaper than monthly.',
      n: ['trial', 'plans', 'yearly'] },
    { id: 'discount', q: 'Are there any discounts?',
      k: ['!group rates|rate', '!discount|coupon|promo|discounts', 'discount', 'discounts', 'coupon', 'coupons', 'promo', 'promo code', 'promotion', 'deal', 'deals', 'special offer', 'on sale', 'nonprofit', 'non profit', 'military', 'scholarship+plan', 'group rate', 'bulk', 'sibling discount', 'referral', 'refer a friend', 'black friday', 'lower price', 'negotiate'],
      a: 'I don’t know of any discount codes right now. Two ways to pay less:\n\n• Pay yearly: $99.99 for one child or $179.99 for two or three, about the price of 10 months\n• Stay on the free version, which includes schedules, messages and alerts\n\nClubs, nonprofits and schools already use it free. For anything special, ask through the contact page.',
      l: [CONTACT], n: ['yearly', 'trial', 'cost'] },
    { id: 'manykids', q: 'What if I have four or more kids?',
      k: ['!4|four|5|five|6|six+kids|children', '!more than 3|more than three+kids|children', '4 kids', 'four kids', '5 kids', 'five kids', '6 kids', '4 children', 'four children', '5 children', 'five children', 'more than three+kids|children', 'more than 3+kids|children', 'big family', 'large family', '4+kids', 'four+kids', 'five+kids', 'six+kids'],
      a: 'The Elite plan covers two or three children, and I don’t have a plan listed for four or more. Send a note through the contact page and ask what they can do.\n\nThe free parts don’t depend on a plan: you can link your children and see all their events in one calendar.',
      l: [CONTACT], n: ['plans', 'parents'] },
    { id: 'planswitch', q: 'Can I change or pause my plan?',
      k: ['!pause|freeze|downgrade', '!happens|lose|keep+cancel', '!come back+cancel', '!upgrade+elite|pro|plan', '!switch+pro|elite|monthly|yearly', 'change+plan', 'switch+plan', 'switch+pro|elite', 'upgrade+elite|plan|pro', 'downgrade', 'pause+plan|subscription', 'pause', 'freeze+plan|subscription', 'off season', 'offseason', 'switch+monthly|yearly', 'cancel+data|lose|keep', 'what happens+cancel', 'lose+cancel', 'after+cancel', 'reactivate', 'resubscribe', 'restart my plan', 'restore+purchase|subscription'],
      a: 'You can manage your plan in the app or in your App Store or Google Play subscription settings.\n\nI don’t see a pause option. If you only want a plan during the season, you can cancel, use it until the end of the period you paid for, and subscribe again later. Schedules, messages and alerts stay free in between.',
      n: ['cancel', 'plans', 'yearly'] },
    { id: 'plandiff', q: 'What’s the difference between Pro and Elite?',
      k: ['!difference|which|compare|vs|or+pro|elite|plan|plans+pro|elite|plan|plans|free', '!free version', 'difference+pro+elite', 'pro or elite', 'pro vs elite', 'elite vs pro', 'elite or pro', 'which plan', 'best plan', 'what plan', 'difference+plan|plans', 'compare+plan|plans', 'free vs paid', 'difference+free+paid', 'free or paid', 'free version', 'plan+should', 'plan+need', 'what+include+free', 'what+get+free'],
      a: 'The number of children. The features are the same:\n\n• Free: schedules, messages and alerts\n• Pro: adds Coach AI video analysis and the athlete journal for one child, $9.99 per month\n• Elite: the same for two or three children, $17.99 per month\n\nBoth have a free trial and a cheaper yearly price.',
      n: ['trial', 'yearly', 'ai'] },
    { id: 'duesfee', q: 'Is there a fee on monthly dues?',
      k: ['!fee|3 percent+dues|tuition|membership|registration', 'fee+dues', '3 percent+dues', 'fee+membership|tuition', '3 percent+tuition|membership|registration', 'dues+extra', 'fee+registration'],
      a: 'The 3% fee is listed for games, competitions and tournaments. I don’t have confirmed details on whether it applies to regular dues or tuition, so please check through the contact page before you set your prices.',
      l: [CONTACT], n: ['fee', 'dues', 'payout'] },
    { id: 'paysafe', q: 'Is it safe to pay in the app?',
      k: ['!store|save|keep|see|steal|secure|safe+card|cards', '!bank+safe|secure', 'safe+pay|payment|card|payments', 'secure+pay|payment|card|payments', 'card+safe|stored|store|save|secure', 'store+card|cards', 'card+information|info|number|details', 'credit card+safe', 'steal+card', 'trust+card', 'is stripe safe', 'who+sees+card', 'bank+safe|secure|info|information'],
      a: 'Payments are handled by companies built for it. Club payments run through Stripe, and family plans are billed by Apple or Google.\n\nTeam Thrive’s Privacy Policy says it doesn’t store full card numbers. Never send card details in a message or through this chat.',
      l: [['Privacy policy', 'privacy-policy.html']], n: ['payout', 'legit', 'privacy'] },
    { id: 'paymethod', q: 'How can I pay?',
      k: ['payment methods', 'what+payment+accept', 'accept+visa|mastercard|amex|cash|check|venmo|paypal|zelle|card|cards|debit', 'pay+cash|check|venmo|paypal|zelle|visa|debit', 'paypal', 'zelle', 'apple pay', 'google pay', 'how do i pay', 'how+pay+plan|subscription', 'where do i pay', 'update+card|payment', 'change+card', 'gift card', 'pay by check', 'pay in cash', 'payment plan', 'installments', 'pay+installments', 'split+payment'],
      a: '• Family plans: you pay through the App Store or Google Play, with whatever payment method is on that account. You update your card there too.\n• Dues and tournaments: you pay in the app through Stripe, and the money goes to your club.\n\nIf you’d like to pay your club by cash, check or in installments, ask the club. They decide what they accept.',
      n: ['paysafe', 'fee', 'dues'] },

    /* ---- The company ---- */
    { id: 'reviews', q: 'What do the reviews say?',
      k: ['!what do+think', '!other parents|other coaches+think|say', '!how many stars', '!coaches|parents|people|kids|anyone+like+it', '!people|parents+saying|say', '!anyone|anybody|people+used|tried', '!is|it+any good', 'reviews+read', 'reviews', 'review of', 'ratings', 'rating', 'rated', 'stars', 'testimonials', 'testimonial', 'what do people think', 'what+people+say|think', 'what+parents+say|think', 'what+coaches+say|think', 'anyone+use|like', 'any good', 'is it good', 'is|app+good', 'references', 'feedback from', 'success stories', 'case study', 'case studies', 'do people like'],
      a: 'On the App Store it’s rated 5 out of 5, from 5 ratings as of December 2026. That’s a small number, because the app only came out in May 2026.\n\nYou can read the latest reviews on the App Store page, or try the app yourself. It’s free to download.',
      l: APPS, n: ['legit', 'demo', 'cost'] },
    { id: 'users', q: 'How many teams use it?',
      k: ['how many+users|clubs|teams|people|downloads|customers|coaches|families|parents|members', 'who+uses+it|this|app', 'who else uses', 'popular', 'well known', 'which+clubs+use', 'what+clubs+use', 'what teams use', 'which teams', 'any clubs near', 'number of users', 'how big is'],
      a: 'I don’t have a number to share. Team Thrive is new: it came out in May 2026 and has been updated regularly since.\n\nIf you’d like to hear how other clubs use it, ask through the contact page.',
      l: [CONTACT], n: ['reviews', 'legit', 'demo'] },
    { id: 'launched', q: 'How long has it been around?',
      k: ['!when+come|came|launch|founded|created', '!how long+been', 'how long+around|business|existed|exist|running|out', 'when+launch|launched|start|started|founded|created|released|made|established|begin', 'how old is team thrive', 'how old+app|company', 'how new', 'is it new', 'brand new', 'new app', 'new company', 'startup', 'start up', 'last update', 'recently updated', 'still updated', 'how often+update|updated'],
      a: 'Team Thrive came out on the App Store in May 2026, so it’s fairly new. It’s updated regularly. Recent versions added club tools, athlete accounts, Journey, coach notes and AI video analysis.',
      n: ['who', 'soon', 'reviews'] },
    { id: 'where', q: 'Where is Team Thrive based?',
      k: ['!where+located|based|office|you guys|company from', '!your address', 'where are you located', 'where are you based', 'where+located|based|headquarters|office', 'headquarters', 'your address', 'mailing address', 'office', 'what city', 'what state+you|company', 'american company', 'us company', 'usa company', 'where+company', 'where+from+you|company|app', 'where are you guys', 'where are you from', 'in person', 'visit you'],
      a: 'TeamThrive LLC lists its address in New York, NY. Team Thrive itself is an app, so clubs can use it from anywhere they can download it. The best way to reach the team is the contact page.',
      l: [CONTACT], n: ['who', 'talk', 'countries'] },
    { id: 'countries', q: 'Can I use it outside the US?',
      k: ['!canada|uk|australia|mexico|ireland|europe|international|internationally|countries|country', '!outside+us|usa', 'canada', 'canadian', 'uk', 'england', 'britain', 'europe', 'european', 'australia', 'australian', 'new zealand', 'mexico', 'india', 'ireland', 'germany', 'france', 'spain', 'israel', 'brazil', 'africa', 'asia', 'international', 'internationally', 'other countries', 'another country', 'outside+us|usa|states|america', 'my country', 'what countries', 'which countries', 'worldwide', 'abroad', 'overseas', 'currency', 'euros', 'pounds', 'available in', 'which states', 'my state', 'all states', 'nationwide'],
      a: 'It works across the US. For other countries, I can’t confirm where it’s available or whether club payments work there.\n\nThe quickest check is to search for Team Thrive in your own App Store or Google Play. If you’d want to collect payments, ask through the contact page first.',
      l: [CONTACT], n: ['app', 'language', 'payout'] },
    { id: 'language', q: 'What languages is it in?',
      k: ['!spanish|french|chinese|portuguese|korean|arabic|hebrew|russian|languages|language', '!translate|translates+messages|message|app', 'language', 'languages', 'spanish', 'espanol', 'french', 'chinese', 'mandarin', 'portuguese', 'hebrew', 'russian', 'korean', 'arabic', 'german', 'italian', 'japanese', 'translate', 'translated', 'translation', 'dont speak english', 'bilingual', 'multilingual', 'other than english'],
      a: 'The App Store lists English as the only language for now. I don’t know of a date for others.\n\nIf your families need another language, tell Team Thrive through the contact page so they know there’s demand.',
      l: [CONTACT], n: ['app', 'feedback'] },
    { id: 'jobs', q: 'Are you hiring?',
      k: ['hiring', 'job', 'jobs', 'career', 'careers', 'internship', 'internships', 'intern', 'work for you', 'work for team thrive', 'work at team thrive', 'work with you guys', 'join your team', 'join the company', 'open positions', 'apply for', 'resume', 'employment', 'ambassador', 'be a tester', 'beta tester', 'volunteer for you'],
      a: 'I don’t have any open roles listed here. If you’d like to work with Team Thrive, send a short note through the contact page saying what you do.',
      l: [CONTACT], n: ['who', 'what'] },
    { id: 'business', q: 'Can I partner, invest or write about you?',
      k: ['!funding|raised|invest|investor|valuation|revenue', '!sponsorship|sponsorships|sponsor', '!interview', '!partner+with|we|you', '!reporter|journalist', 'invest', 'investor', 'investors', 'investing', 'investment', 'funding', 'raise+money|round', 'valuation', 'revenue', 'stock', 'shares', 'partner', 'partnership', 'partnerships', 'partner with you', 'sponsor', 'sponsorship', 'sponsors', 'affiliate', 'reseller', 'collaborate', 'press', 'media inquiry', 'journalist', 'reporter', 'interview', 'podcast', 'influencer', 'advertise with', 'white label', 'acquire', 'acquisition', 'pitch deck', 'sell you', 'vendor', 'proposal'],
      a: 'Thanks for your interest. Send a note through the contact page saying who you are and what you have in mind, and it will reach the right person at Team Thrive.\n\nI can’t share financial or business details here.',
      l: [CONTACT, ['About us', 'about.html']], n: ['who', 'what'] },
    { id: 'social', q: 'Are you on social media?',
      k: ['instagram', 'facebook page', 'tiktok', 'twitter', 'linkedin', 'youtube', 'social media', 'socials', 'follow you', 'follow+team thrive', 'newsletter', 'mailing list', 'blog', 'updates by email'],
      a: 'I don’t have official social accounts to point you to here. For news about the app, check the version history on the App Store or Google Play, or ask through the contact page.',
      l: [CONTACT], n: ['soon', 'talk'] },
    { id: 'feedback', q: 'How do I send feedback or ideas?',
      k: ['feedback', 'suggestion', 'suggestions', 'suggest', 'feature request', 'request a feature', 'i have an idea', 'have an idea', 'you should add', 'can you add+feature', 'please add', 'i wish', 'would be nice if', 'would be great if', 'improve the app', 'leave a review', 'write a review', 'rate the app', 'complaint', 'complain', 'file a complaint'],
      a: 'Team Thrive would like to hear it. Send your idea or complaint through the contact page and say which team or role you’re in, so they understand how you’d use it.\n\nIf you like the app, a review on the App Store or Google Play helps too.',
      l: [CONTACT].concat(APPS), n: ['soon', 'talk'] },
    { id: 'response', q: 'How long until I hear back?',
      k: ['!how long+reply|response|respond|answer|hear', '!someone+get back', '!how fast|quickly|soon+respond|reply|answer|response', 'how long+reply|respond|response|answer|hear|back', 'when+reply|respond|hear back|answer', 'response time', 'nobody+replied|answered|responded', 'no one+replied|answered|responded|answers', 'no response', 'no reply', 'havent heard back', 'didnt hear back', 'never got back', 'still waiting', 'support hours', 'your hours', 'what are your hours', 'open on weekends', 'business hours', 'are you open', '24 7', 'waiting for a reply'],
      a: 'Team Thrive replies by email after you send the contact form. I don’t have an exact time or set hours.\n\nIf you’ve been waiting, check your spam folder, then send another note and mention the first one. If it’s about your team, your coach or club may be faster.',
      l: [CONTACT], n: ['talk', 'app'] },
    { id: 'phonecall', q: 'Is there a phone number?',
      k: ['phone number', 'number to call', 'can i call', 'call you', 'call someone', 'call me', 'telephone', 'hotline', 'phone support', 'email address', 'your email', 'whats your email', 'support email', 'live chat', 'text you'],
      a: 'There’s no support phone number on the site. The contact page is the best way to reach someone: fill out the short form and Team Thrive replies by email.\n\nIf you’d rather talk, say so in your message and ask for a call.',
      l: [CONTACT], n: ['book', 'response', 'talk'] },
    { id: 'legal', q: 'Where are the legal terms?',
      k: ['!liable|liability|sue|lawsuit|lawyer', '!responsible+hurt|injured|injury', '!terms', '!agreeing+terms', 'terms', 'terms of service', 'terms and conditions', 'legal', 'lawsuit', 'sue', 'lawyer', 'attorney', 'arbitration', 'liability', 'liable', 'waive', 'user agreement', 'eula', 'legal responsibility', 'who is responsible if', 'responsible+injury|hurt', 'your policies', 'the policies', 'copyright', 'dmca', 'intellectual property'],
      a: 'The Terms of Service cover how the app works legally, including payments, liability and how disputes are handled. The Privacy Policy and Parental Consent pages cover children’s information.\n\nTeam Thrive is software. Clubs and coaches run the practices and games, and they’re responsible for supervising them. I can’t give legal advice.',
      l: [['Terms of Service', 'terms-of-service.html'], ['Privacy policy', 'privacy-policy.html'], ['Parental consent', 'parental-consent.html']], n: ['privacy', 'cancel'] },
    { id: 'person', q: 'Who are Aliza, Courtney and Craig?',
      k: ['!ena', '!who is+aliza|craig|courtney|ronas', '!about+founder', 'aliza', 'avital', 'caplan', 'courtney', 'guertin', 'craig', 'zappa', 'ronas', 'ena gymnastics', 'who developed', 'developer', 'developers', 'the founder', 'who founded'],
      a: '• Aliza Avital-Caplan is the founder and CEO. She has 20 years in real estate and is the mother of a competitive gymnast.\n• Courtney Guertin is the technical co-founder and former CTO of Ease.\n• Craig Zappa is an advisor. He owns ENA Gymnastics and has coached for 38 years.\n• Ronas IT is the studio that builds the app.',
      l: [['About us', 'about.html']], n: ['who', 'legit', 'talk'] },
    { id: 'samename', q: 'Is this the right Team Thrive?',
      k: ['!another|other|different|two+team thrive+which|one|app|same', 'another+team thrive', 'different+team thrive', 'other+team thrive', 'same+thrive', 'thrive+mental|therapy|wellness|global|market|fitness', 'right app', 'which+app+right|correct|one', 'cant find+app|store', 'cannot find+app|store', 'find+app+store', 'not+showing+store', 'official app', 'why+called|name+thrive', 'where+name+come'],
      a: 'Look for “Team Thrive” in the Sports category, made by TeamThrive LLC. There are other apps with similar names, so the links below are the safest way to get the right one.\n\nIf it doesn’t show up on an iPhone, check that you have iOS 16.4 or later.',
      l: APPS, n: ['app', 'phones', 'legit'] },

    /* ---- Getting set up and fixing problems ---- */
    { id: 'phones', q: 'Will it work on my phone?',
      k: ['!coaches+parents+same phone', '!storage|space', '!old|older+phone|iphone|android', '!same+phone', '!run on|work on+iphone|android|samsung|pixel', 'work+iphone|android|samsung|pixel|phone', 'old+phone|iphone|android', 'older+phone|iphone|android', 'iphone 7', 'iphone 8', 'iphone x', 'iphone 6', 'iphone 11', 'iphone 12', 'what version', 'which version', 'ios version', 'android version', 'ios', 'compatible', 'compatibility', 'compatible with', 'requirements', 'system requirements', 'my+phone+work|support|run', 'both iphone and android', 'iphone and android', 'how big+app|download', 'storage', 'how much space', 'file size', 'megabytes'],
      a: '• iPhone: you need iOS 16.4 or later, which runs on the iPhone 8 and newer. The download is about 76 MB.\n• Android: Google Play tells you on the app’s page whether your phone can run it.\n\nCoaches and parents can use different phones on the same team.',
      l: APPS, n: ['app', 'tablet', 'web'] },
    { id: 'tablet', q: 'Does it work on a tablet or watch?',
      k: ['!ipad|tablet', '!apple watch', 'ipad', 'tablet', 'tablets', 'kindle', 'fire tablet', 'apple watch', 'smart watch', 'smartwatch', 'watch app', 'apple tv', 'on a tv', 'on my tv'],
      a: 'Team Thrive is designed for phones. The App Store lists it for iPhone and doesn’t show an iPad, Apple Watch or TV version. iPhone apps can usually open on an iPad, just not full size.\n\nOn an Android tablet, Google Play will tell you if it can be installed.',
      l: APPS, n: ['phones', 'web'] },
    { id: 'nophone', q: 'What if someone doesn’t have a smartphone?',
      k: ['!doesnt have|dont have|no|need|share|without+phone|smartphone', '!flip phone', '!too young+phone', 'doesnt have+phone|smartphone', 'dont have+phone|smartphone', 'without a phone', 'no phone', 'no smartphone', 'flip phone', 'need+phone', 'have no phone', 'kid+need+phone', 'child+need+phone', 'share+phone', 'too young for a phone', 'doesnt own a phone'],
      a: 'A child doesn’t need a phone. A parent can follow the schedule, messages and payments from their own account, and children under 13 can’t have an account anyway.\n\nIf a parent has no smartphone, there isn’t a web version yet, so the coach would need to reach them another way for now.',
      n: ['parents', 'web', 'under13'] },
    { id: 'login', q: 'I can’t log in',
      k: ['!verification|confirmation+code|email', '!get+into+account', '!password', '!cant+log|login|sign', 'cant log in', 'cannot log in', 'cant login', 'cant sign in', 'cannot sign in', 'log in+problem|issue|trouble|wont|not|cant|help', 'login+problem|issue|trouble|wont|not|cant|help|error', 'sign in+problem|issue|trouble|wont|not', 'forgot+password', 'forgot my password', 'reset+password', 'reset my password', 'change+password', 'password', 'locked out', 'locked+account', 'verification code', 'confirmation email', 'didnt get+code|email', 'wrong password', 'username', 'which email', 'two factor', 'account+locked|disabled|suspended|banned', 'kicked me out', 'logged me out', 'signed out'],
      a: 'Try these first:\n\n1. Use the same email you signed up with, or the one your invitation went to.\n2. Look for a password reset on the sign-in screen, then check your spam folder.\n3. Update the app and try again.\n\nIf you still can’t get in, send a note through the contact page with the email on your account. Never send your password.',
      l: [CONTACT], n: ['crash', 'join', 'talk'] },
    { id: 'crash', q: 'The app isn’t working',
      k: ['!screen+black|blank|white|frozen|stuck', '!technical+issue|issues|problem|problems|difficulties', '!nothing happens', '!app+crashing|crashes|crash|broken|frozen|froze|glitching', '!not working|isnt working|stopped working|wont open|wont load', 'not working', 'isnt working', 'doesnt work', 'stopped working', 'wont open', 'wont load', 'not loading', 'crash', 'crashes', 'crashing', 'crashed', 'keeps crashing', 'freezes', 'freezing', 'frozen', 'glitch', 'glitching', 'glitchy', 'buggy', 'bug', 'bugs', 'broken', 'error', 'errors', 'error message', 'slow', 'laggy', 'blank screen', 'black screen', 'white screen', 'stuck', 'something+wrong+app', 'app+down', 'is it down', 'server down', 'wont install', 'cant install', 'wont download', 'cant download', 'wont update', 'having issues', 'having problems', 'technical issue', 'tech support', 'something went wrong', 'spinning'],
      a: 'Sorry about that. These fix most problems:\n\n1. Close the app completely and open it again.\n2. Check your internet connection.\n3. Update Team Thrive in the App Store or Google Play. iPhone needs iOS 16.4 or later.\n4. Restart your phone.\n\nIf it’s still happening, tell Team Thrive through the contact page: your phone model, what you tapped, and what you saw.',
      l: [CONTACT], n: ['login', 'phones', 'notifoff'] },
    { id: 'notifoff', q: 'I’m not getting notifications',
      k: ['!notifications|alerts+stopped|broken|not working|isnt working|dont work', '!mute|silence', '!turn off|turn on+notifications|alerts|reminders', '!not getting|didnt get|not receiving+notifications|alert|alerts|notification|messages', 'not getting+notifications|alerts|messages|reminders', 'not receiving+notifications|alerts|messages|reminders', 'didnt get+notification|alert|notified|message|reminder', 'didnt+notified', 'no notifications', 'notifications+not|wont|dont|stopped|broken', 'alerts+not|dont|stopped', 'missed+alert|message|notification', 'turn off+notifications|alerts', 'turn on+notifications|alerts', 'mute', 'silence', 'disable+notifications|alerts', 'too many+notifications|alerts|messages', 'stop+notifications|alerts', 'enable notifications', 'notification settings', 'annoying+notifications'],
      a: 'You control alerts in your phone’s settings: open Settings, find Team Thrive under your apps or notifications, and turn them on or off.\n\nIf they’re on but nothing arrives:\n\n• Check that Do Not Disturb or a Focus mode isn’t on\n• Update the app\n• Ask your coach whether you were included\n\nStill nothing? Send a note through the contact page.',
      l: [CONTACT], n: ['schedule', 'messages', 'crash'] },
    { id: 'invite', q: 'My invitation doesn’t work',
      k: ['!code|link|invite|invitation+isnt working|not working|stopped working|doesnt work|wont work|wont open', '!team code|invite code|invitation code', '!lost|expired|broken|invalid|wrong+link|invite|code|invitation', '!never|didnt+invite|invitation|link', '!link|code|invitation|invite+doesnt work|not working|isnt working|broken', 'link+work|working|broken|expired|dead', 'invite+work|working|expired|broken', 'invitation+work|working|expired|broken', 'code+work|working|expired|invalid', 'invalid+code|link|invite', 'expired', 'lost+link|invite|invitation|code', 'never got+invite|invitation|link|code', 'didnt get+invite|invitation|link', 'did not get+invite|invitation|link', 'no invitation', 'no invite', 'dont have+invite|invitation|link|code', 'where+invite|invitation|code', 'resend', 'new link', 'wrong team', 'wrong+link|code', 'joined the wrong'],
      a: 'Ask your coach or club to send you a new invitation. They control the links for their team, so they can fix this faster than anyone.\n\nBefore you open the new one, install the app or update it. If you joined the wrong team, ask that coach to remove you.\n\nStill stuck? Use the contact page and name your club, but not your child.',
      l: [CONTACT], n: ['join', 'login'] },
    { id: 'invitepeople', q: 'How do I invite my team?',
      k: ['!add+players|player|athlete|athletes|parents|parent', '!remove|kick+player|someone|parent|athlete|kid+team|roster|off|remove', 'invite+parents|team|players|athletes|families|people|members|everyone', 'add+parents|players|athletes|members|families|kids|player|athlete|parent', 'send+invite|invites|invitation|invitations|link', 'get+parents+join|sign|app|on', 'get everyone', 'share+link', 'how+parents+join|added', 'bring my team', 'remove+player|athlete|parent|coach|member|someone', 'kick+out|off+player|parent|someone'],
      a: 'Coaches and clubs share one invitation link. Parents open it on their phone, join the team, and link their children, so you don’t have to add each parent by hand.\n\nYou can add athletes and staff from your roster, or import a roster you already have. Coaches manage who is on the team from the same place.',
      n: ['start', 'coaches', 'assistant'] },
    { id: 'setuptime', q: 'How long does setup take?',
      k: ['!training+coaches|parents|staff', '!take+lot|much+time', '!easy|hard|difficult|complicated+use|set|learn|it', '!how long+set up|get going|get started|to start', 'how long+set|setup|start|onboard|get+up|going|started|running', 'how long+take', 'hard+use|set|setup|learn', 'easy+use|set|setup|learn', 'difficult', 'complicated', 'simple', 'user friendly', 'not tech savvy', 'not good with technology', 'bad with technology', 'not technical', 'tech savvy', 'learning curve', 'tutorial', 'instructions', 'user guide', 'manual', 'training', 'how+learn+use', 'time consuming', 'lot of work'],
      a: 'It depends on how many teams you have, so I won’t promise a time. A single team needs a roster, a few events and one link to share with parents.\n\nTo make it easier:\n\n• New coaches and parents get a quick tour in the app\n• You can import a roster you already have\n• Team Thrive can set up your teams for you. Ask through the contact page.',
      l: [DEMO, CONTACT], n: ['start', 'demo', 'clubs'] },
    { id: 'importfile', q: 'Can I import from a spreadsheet?',
      k: ['!import|upload|transfer|copy|migrate|move+roster|spreadsheet|excel|csv|data', 'import+excel|spreadsheet|csv|sheet|sheets|teamsnap|sportsengine|file', 'excel', 'spreadsheet', 'spreadsheets', 'csv', 'google sheets', 'upload+roster|list|spreadsheet', 'transfer+roster|data|team|everything', 'move+data|roster|everything|over', 'copy+roster', 'bring+roster|data', 'migrate', 'switch+from', 'switching from', 'export+from'],
      a: 'You can import a roster you already have, and coaches can bring athletes over from another team. I don’t have a list of the exact file types.\n\nIf you’re moving a whole club from another app or a spreadsheet, ask through the contact page. Team Thrive can set up your teams and rosters for you.',
      l: [CONTACT], n: ['start', 'clubs', 'compare'] },
    { id: 'noteam', q: 'Can I use it without a team?',
      k: ['without a team', 'without a club', 'without a coach', 'dont have a team', 'no team', 'not on a team', 'by myself', 'on my own', 'just me', 'just for myself', 'individual athlete', 'individually', 'team+not+on|using|use', 'coach+not|doesnt+use', 'coach doesnt use', 'club doesnt use', 'club+doesnt+use', 'team doesnt use', 'my team isnt', 'solo athlete', 'private coach', 'private lessons', 'personal trainer', 'homeschool', 'homeschooled'],
      a: 'You can download it and make an account, but schedules, messages and payments come from a team, so it works best when your coach or club is on it.\n\nIf they aren’t, a coach can start a team for free. Send them the demo so they can see it. With a family plan, you can also get AI feedback on your athlete’s videos.',
      l: [DEMO], n: ['tellcoach', 'plans', 'ai'] },
    { id: 'tellcoach', q: 'How do I get my club to use it?',
      k: ['!our|my|the+team|club|gym|league|coach|school+switch|switching+this|to', '!get+my|our|the+club|coach|league|team|gym+board|use|using|join|switch', '!pitch+board', '!talk to+my coach|our director|my club|our board', '!parents+hate|wont|refuse|dont want', '!convince', 'get|convince|persuade|tell|ask|recommend|suggest|show|pitch+my|our|the+club|coach|gym|team|school|league+use|switch|try|join|about|this|it', 'convince', 'recommend+coach|club|team|gym', 'tell my coach', 'tell my club', 'show my coach', 'suggest+coach|club', 'board+approve|approval|convince', 'parents+wont|refuse|resist|another app', 'another app', 'yet another', 'one more app', 'too many apps'],
      a: 'Three things usually matter to a club:\n\n• It’s free for clubs and coaches, with no subscription\n• It can replace the separate scheduling, chat and payment apps, so families check one place\n• Team Thrive can set up the teams and rosters for them\n\nSend them the three-minute demo, or have them write in through the contact page.',
      l: [DEMO, CONTACT], n: ['demo', 'clubs', 'cost'] },
    { id: 'required', q: 'Do I have to use the app?',
      k: ['!dont want+download|app|join|use', '!app|this+required|mandatory|optional', '!really need', '!have to+use|download|join', 'do i have to use', 'have to use', 'have to download', 'have to join', 'required to use', 'required to download', 'mandatory', 'do i need the app', 'need to download', 'opt out', 'dont want+app|download|use|account', 'dont want to use', 'coach+making|makes|requires+us|me|app', 'why+need+app', 'why do i need', 'is it optional'],
      a: 'That’s up to your club or coach, since they choose how to run the team. If you’d rather not use it, ask them how else you’ll get schedules and messages.\n\nFollowing your team is free, and you can ask for your account to be deleted later.',
      n: ['parentpay', 'privacy', 'delete'] },

    /* ---- Who it suits ---- */
    { id: 'smallteam', q: 'Can I use it for just one team?',
      k: ['!small|tiny|little+team|club|gym|league', '!only+big|large', '!only|just|single+one team|single team', '!one team+ok|okay|enough|fine|use', 'one team', 'single team', 'just one', 'only one team', 'small team', 'small club', 'tiny', 'only have+kids|players|athletes', 'too small', 'small group', 'little team', 'rec team', 'recreational', 'rec league', 'just my team', 'minimum+team|size|players|number'],
      a: 'A coach can run a single team, and it’s free. You get the roster, calendar, messages and attendance without setting up a whole club.\n\nIt suits recreational teams as well as competitive ones, and you can add more teams later.',
      n: ['coaches', 'start', 'cost'] },
    { id: 'bigclub', q: 'Can it handle a big club?',
      k: ['!40|30|20|50|60+teams', '!how many+teams|players|athletes|coaches+can|have|add|limit', '!unlimited', '!limit+how|players|teams|coaches|number', '!hundreds|thousands', 'large club', 'big club', 'huge club', 'big organization', 'large organization', 'large league', 'big league', 'hundreds of', 'thousands of', '100+teams|athletes|kids|players', '200+teams|athletes|kids|players', '300+teams|athletes|kids|players', '500+teams|athletes|kids|players', '1000+teams|athletes|kids|players', 'limit', 'limits', 'maximum', 'max+teams|players|athletes|size', 'how many+add|have|create', 'unlimited', 'multiple locations', 'several locations', 'two locations', 'multiple+sports|gyms|locations|age', 'scale'],
      a: 'It’s built for clubs with several teams, age groups or sports. You see every team in one overview and switch between them, with attendance and payment reports across all of them.\n\nI don’t have a published limit on teams or athletes. For a large club, talk to Team Thrive first. They can set up your teams for you.',
      l: [CONTACT, DEMO], n: ['clubs', 'start', 'reports'] },
    { id: 'adults', q: 'Can adult teams use it?',
      k: ['!just|only+for kids|children|youth', '!adult|adults', '!im 18|turns 18|over 18|college team', 'adult team', 'adult league', 'adult teams', 'adult leagues', 'adults', 'adult', 'college team', 'college club', 'university', 'mens league', 'womens league', 'beer league', 'over 18', '18 and over', 'older than 18', 'turns 18', 'turned 18', 'im 18', 'i am 18', 'not youth', 'masters'],
      a: 'Team Thrive is built for youth sports, so the family and safety features assume young athletes. Adults 18 and older can have their own accounts, but I don’t have details on running an adult team.\n\nThe core tools, like rosters, scheduling and messages, are free to try. For anything specific, ask through the contact page.',
      l: [CONTACT], n: ['what', 'sports', 'athletes'] },
    { id: 'school', q: 'Can schools use it?',
      k: ['!school+use|using|this|sign|team|teams|district|can', '!high|middle|elementary+school+use|team|teams', '!athletic director', 'school team', 'school teams', 'school sports', 'high school team', 'middle school', 'high school teams', 'athletic director', 'athletic department', 'our school', 'my school', 'for schools', 'for a school', 'schools', 'elementary school', 'prep school', 'boarding school', 'district', 'pe class', 'ferpa', 'charter school'],
      a: 'Schools are free, the same as clubs, with no subscription. Athletic directors can see every team, coach and roster in one place, and coaches handle their own schedules and messages.\n\nIf your school or district has its own privacy or approval rules, ask Team Thrive through the contact page before you roll it out.',
      l: [['For organizations', 'for-organizations.html'], CONTACT], n: ['clubs', 'start', 'privacy'] },
    { id: 'camp', q: 'Does it work for camps and other programs?',
      k: ['camp', 'camps', 'summer camp', 'clinic', 'clinics', 'after school', 'afterschool', 'day care', 'daycare', 'church', 'scouts troop', 'boy scouts', 'girl scouts', 'marching band', 'band', 'theater', 'theatre', 'choir', 'robotics', 'chess', 'esports', 'club+not+sports', 'non sports', 'ymca', 'community center', 'parks and rec', 'parks and recreation', 'lessons'],
      a: 'It’s built around sports teams, but a camp or program can use the same basics: a roster, a calendar, messages and payments. I can’t promise every feature will fit something that isn’t a sport.\n\nIt’s free for organizations, so you can try it with one group, or describe your program through the contact page.',
      l: [CONTACT], n: ['sports', 'start', 'cost'] },
    { id: 'family', q: 'Can both parents or grandparents use it?',
      k: ['!another adult|someone else+pick|get|see|have|join|alerts|schedule', '!adult+pick', '!grandma|grandpa|grandparents|grandparent|nanny|babysitter|stepparent|stepmom|stepdad|spouse|husband|wife|divorced|custody', '!both parents', '!my ex', 'both parents', 'both+parents|us', 'other parent', 'second parent', 'two parents', 'my husband', 'my wife', 'my spouse', 'my partner', 'my ex', 'ex husband', 'ex wife', 'divorced', 'separated', 'custody', 'co parent', 'coparent', 'grandparent', 'grandparents', 'grandma', 'grandpa', 'grandmother', 'grandfather', 'nanny', 'babysitter', 'step mom', 'step dad', 'stepmom', 'stepdad', 'stepparent', 'aunt', 'uncle', 'share+account|login|plan', 'family sharing', 'another adult', 'foster', 'guardian'],
      a: 'A child’s account is set up by a parent or legal guardian, who links the child to their own account. I don’t have confirmed details on adding a second parent or a grandparent, or on sharing one paid plan.\n\nAsk your coach whether they can invite another adult, or check through the contact page. If there’s a custody arrangement, tell your club directly.',
      l: [CONTACT], n: ['parents', 'join', 'safety'] },
    { id: 'coachparent', q: 'What if I’m a coach and a parent?',
      k: ['!i coach+my daughter|my son|my kid|my child|my own', '!coach+team+my daughter|my son|my kid|my child', '!coach+and+parent', 'coach+and+parent', 'parent+and+coach', 'coach+parent+both', 'coach+my+own+kid|son|daughter|child', 'both a coach and', 'coach my son', 'coach my daughter', 'coach my kid', 'two roles', 'multiple roles', 'more than one role', 'switch roles', 'parent coach', 'player coach'],
      a: 'Coaches and parents use the same app. The coach tools are free, and so are the parent basics like the family calendar and messages.\n\nI don’t have confirmed details on switching between both roles in one account. Ask through the contact page if you coach one team and have a child on another.',
      l: [CONTACT], n: ['coaches', 'parents'] },
    { id: 'multiteam', q: 'Can my child be on more than one team?',
      k: ['!more than one+team|sport|club', '!two teams|2 teams', '!multiple|two|several|different+teams|sports|clubs+my|kid|kids|child|son|daughter|see|once', 'two teams', '2 teams', 'more than one team', 'multiple teams+kid|child|son|daughter|player', 'two sports', '2 sports', 'different sports', 'several sports', 'multiple sports', 'more than one sport', 'two different', 'plays+and', 'different clubs', 'two clubs', 'each kid', 'different schedules'],
      a: 'Your calendar brings together every child’s events, even when they’re on different teams or play different sports. You can open any event for the time, place and coach’s notes.\n\nJourney also keeps an athlete’s history with every team, with statistics for each season.',
      n: ['parents', 'journey', 'join'] },
    { id: 'changeteam', q: 'What happens when we change teams?',
      k: ['!end+season', '!moving+team|club|gym', '!leave|leaving|left+club|team|gym', '!switching|change|changing+gyms|clubs|teams|gym', 'change+teams|team|clubs|club|gyms', 'switch+teams|clubs|gyms|team', 'move+to+team|club', 'new+team|club+season', 'left the team', 'leaving the club', 'leaving our club', 'quit the team', 'transfer+team|club', 'next season', 'new season', 'end of season', 'season ends', 'season is over', 'moves up', 'aged out', 'old team'],
      a: 'Your athlete’s history goes with them. Journey keeps a record of every team they’ve been on, with statistics for each season.\n\nTo join the new team, use its invitation link. If you have a paid plan, it’s tied to your family, not your club, so check whether you still need it.',
      n: ['journey', 'join', 'cancel'] },

    /* ---- Features people ask about ---- */
    { id: 'reports', q: 'What reports do clubs get?',
      k: ['!reports|report+email|payment|payments|attendance|financial|club|who', '!dashboard|analytics', 'report', 'reports', 'reporting', 'analytics', 'dashboard', 'financial+report|overview|reports', 'finances', 'bookkeeping', 'accounting', 'see+all+teams', 'overview of', 'track+club', 'metrics', 'insights', 'data on'],
      a: 'Clubs get attendance and payment reports across every team, plus an overview of teams, coaches and members. Coaches can also have reports about their club emailed to them from their profile.',
      n: ['clubs', 'dues', 'attendance'] },
    { id: 'calsync', q: 'Does it sync with my calendar?',
      k: ['!sync+calendar', '!google|apple|iphone|outlook|phone+calendar', '!export+calendar', 'google calendar', 'apple calendar', 'outlook', 'ical', 'icloud calendar', 'phone calendar', 'my calendar', 'sync', 'syncs', 'syncing', 'sync+calendar', 'subscribe+calendar', 'add+to+calendar', 'connect+calendar', 'link+calendar', 'export+calendar|schedule', 'family calendar'],
      a: 'I can’t confirm whether it connects to Google, Apple or Outlook calendars. Ask through the contact page if you rely on one.\n\nTeam Thrive has its own calendar with every team’s practices, games and tournaments, plus reminders and alerts when something changes.',
      l: [CONTACT], n: ['schedule', 'parents'] },
    { id: 'integrations', q: 'Does it connect with other software?',
      k: ['integrate', 'integrates', 'integration', 'integrations', 'integrate with', 'quickbooks', 'zapier', 'api', 'connect+with+software|system|website', 'xero', 'salesforce', 'slack', 'google classroom', 'embed', 'on our website', 'webhook', 'single sign on', 'sso'],
      a: 'The one connection I can confirm is Stripe, which clubs use to collect payments. I don’t have a list of other integrations.\n\nIf you need it to work with something specific, like your accounting software or website, name it in a note through the contact page.',
      l: [CONTACT], n: ['payout', 'calsync', 'clubs'] },
    { id: 'export', q: 'Can we take our data with us?',
      k: ['!export|print|printable', '!take+data', '!own|owns+data|video|videos|content|photos', '!shut down|out of business', 'export', 'exports', 'export data', 'download+data|roster|report|reports', 'print', 'print+roster|schedule', 'printable', 'pdf', 'take+data+leave', 'data+leave', 'own+data|content|videos|photos', 'who owns', 'backup', 'back up', 'if we leave', 'if you shut down', 'go out of business', 'shut down', 'shuts down', 'close down', 'bankrupt'],
      a: 'What you upload stays yours. The Terms of Service say you keep ownership of your content, such as photos, video and messages.\n\nI don’t have details on exporting or printing rosters and reports. If that matters to your club, ask through the contact page before you move everything over.',
      l: [['Terms of Service', 'terms-of-service.html'], CONTACT], n: ['importfile', 'privacy', 'delete'] },
    { id: 'health', q: 'Can it store medical or emergency information?',
      k: ['!allergies|allergy|asthma', '!medical|emergency|allergy|allergies|inhaler|hipaa', '!track+injuries|injury', '!sports physical|physical form', 'medical+form|forms|info|information|record|records|release', 'emergency contact', 'emergency contacts', 'allergy', 'allergies', 'health+form|forms|info|information|records', 'medication', 'inhaler', 'epipen', 'track+injury|injuries', 'injury+report|log|track|tracking', 'hipaa', 'doctors note', 'physical form', 'sports physical', 'insurance card', 'special needs', 'disability', 'autism'],
      a: 'A parent or club can choose to add health and emergency details, such as an injury, a medical note or an emergency contact. It’s optional, and the Privacy Policy treats it as sensitive.\n\nIt isn’t a medical record, so tell your coach directly about anything serious, like an allergy or medication.',
      l: [['Privacy policy', 'privacy-policy.html']], n: ['privacy', 'dues', 'safety'] },
    { id: 'media', q: 'Will you use my child’s photos?',
      k: ['!use+photos|pictures|videos|picture+kids|kid|child|childs|marketing|ads', '!who+see+videos|video|photos', '!videos|photos|pictures+public|private', '!share|upload|post|take down+photos|photo|pictures|picture', 'use+photo|photos|picture|pictures|video|videos|image|images+my|kid|child|advertising|marketing', 'photo+release', 'photo+consent|permission', 'media release', 'marketing+photo|photos|child|kid|kids', 'post+photos|pictures|videos', 'share+photos|pictures|videos', 'upload+photos|pictures', 'photo album', 'photo sharing', 'take down+photo|video|picture', 'remove+photo|video|picture', 'videos+private|public', 'who+see|sees|watch|watches+video|videos|photos'],
      a: 'Team Thrive doesn’t use children’s photos or videos in marketing unless a parent gives separate permission. That permission is off by default, and you can take it back.\n\nPhotos and videos of a child can only be uploaded by a parent, or with a parent’s documented consent. A parent can ask for them to be removed at any time through the contact page.',
      l: [['Parental consent', 'parental-consent.html'], CONTACT], n: ['safety', 'privacy', 'delete'] },
    { id: 'aitrust', q: 'How accurate is the AI?',
      k: ['!is+ai+any good|good', '!ai+any good', '!ai+any good|good|wrong|accurate|reliable|trust|replace', '!better+real coach|coach|human', '!accurate|accuracy', '!how|what+ai+work|works|look|looks', 'accurate', 'accuracy', 'ai+wrong|mistake|mistakes|trust|good|reliable|correct|accurate', 'how good+ai', 'trust the ai', 'replace+coach|coaches', 'better than a coach', 'instead of a coach', 'ai+replace', 'does the ai work', 'ai+actually+work|help', 'how+ai+work', 'what+ai+look|see|check', 'chatgpt', 'which ai', 'what ai'],
      a: 'Treat it as a second pair of eyes, not a final answer. Coach AI looks at the video, breaks it down and suggests what to work on, and AI can get things wrong.\n\nIt’s a training tool and doesn’t replace a coach. Check anything important with your coach, especially a new or risky skill.',
      n: ['ai', 'coaches', 'plans'] },
    { id: 'aidata', q: 'What happens to videos I upload?',
      k: ['!how long+keep|store|stored|kept+video|videos|data|footage', '!delete|deleted+video|videos', '!train+ai|video|videos', '!happens+video|videos', 'ai+train|training|trained+video|videos|data|kid|child', 'train+ai', 'videos+train|used|stored|kept|deleted|happen|happens', 'video+stored|kept|deleted|happen|happens', 'what happens to+video|videos', 'how long+keep|store|kept+video|videos|data', 'ai+privacy|private|safe', 'ai+my kid|child', 'video+privacy'],
      a: 'They’re used to provide the features you turn on, like video analysis. Team Thrive doesn’t sell personal information, and you can ask for a child’s videos to be deleted.\n\nI don’t have a confirmed answer on how long videos are kept, or whether they’re used to improve the AI. If that matters to you, ask through the contact page before uploading.',
      l: [['Privacy policy', 'privacy-policy.html'], CONTACT], n: ['media', 'privacy', 'ai'] },
    { id: 'aivideo', q: 'What kind of video can I upload?',
      k: ['!how long|how many|what kind|format|formats|upload|record|film+video|videos|clip|full game', '!special camera|gopro', 'what+video|videos|format|formats|upload', 'video+format|length|long|size|limit|quality|camera', 'how long+video|clip|clips', 'record+video|game|practice', 'film+game|practice', 'special camera', 'what camera', 'camera', 'gopro', 'phone video', 'from my phone', 'full game', 'whole game', 'mp4', 'how+upload+video', 'upload+video|videos|clip|clips|film|footage', 'how many videos'],
      a: 'A game or practice video from your phone is fine. You don’t need a special camera. Hold the phone steady, keep the athlete in view, and use a clear clip of what you want feedback on.\n\nI don’t have the exact limits on length, size or number of videos. The app will tell you when you upload.',
      n: ['ai', 'aitrust', 'plans'] },
    { id: 'highlights', q: 'Can we make a highlight reel?',
      k: ['!highlight|highlights|mixtape', 'highlight reel', 'highlight reels', 'highlight video', 'highlight tape', 'highlights video', 'make+highlight|highlights', 'edit+video|videos', 'cut+video|clips', 'mixtape'],
      a: 'Athletes 13 and older can add highlights to their profile, along with their position and stats. I don’t see a tool for editing clips into a reel, so you’d make that elsewhere and add it.\n\nWho sees it stays limited: for anyone under 18, recruiting visibility is off unless a parent turns it on.',
      n: ['athletes', 'recruit', 'ai'] },
    { id: 'kidmessages', q: 'Can I see my child’s messages?',
      k: ['!see|read|monitor|check+what|messages|chats|texts+my|coach+kid|kids|son|daughter|child|sends|daughters|sons|childs', '!coach+message|text|contact+my+privately|private|one', '!parental control|parental controls', 'see|read|monitor|view|check|supervise+my|kids|child|sons|daughters+messages|chats|texts|conversations|chat', 'monitor+kid|child|son|daughter|messages', 'parental controls', 'parental control', 'private messages', 'one on one', 'message+privately|private', 'coach+message|text+my|kid|child|athlete|minor+private|privately|directly|alone', 'group chat+kids'],
      a: 'I don’t have confirmed details on whether parents can read an athlete’s chats, so please ask through the contact page if that decides it for you.\n\nWhat I can tell you: children under 13 can’t have an account, athletes 13 and older need your consent, and adults may only contact young athletes about the team. You’re also responsible for supervising your child’s account.',
      l: [CONTACT, ['Acceptable use', 'acceptable-use.html']], n: ['safety', 'under13', 'reportuser'] },
    { id: 'reportuser', q: 'How do I report someone?',
      k: ['!spamming|spam', '!inappropriate+post|message|photo|content|picture|comment', '!report+someone|coach|parent|user|person|player', '!block+someone|person|user|parent', '!hacked+account', '!someone+using+account', 'report+someone|user|person|coach|parent|player|message|account|adult|profile|abuse', 'report someone', 'block+someone|user|person|parent|player', 'block', 'inappropriate', 'someone is pretending', 'impersonating', 'fake+account|profile|coach', 'stolen account', 'my account was hacked', 'account+hacked', 'got hacked', 'someone+using+my|account', 'spam', 'strange message', 'weird message', 'suspicious'],
      a: 'If anyone is in danger, call 911 first.\n\nTo report a person, message or account, use the reporting tools in the app or send a note through the contact page. Say what happened and when, and keep screenshots. Tell your club too, since they’re responsible for their coaches and staff.\n\nTeam Thrive can remove content and close accounts, and it works with law enforcement on child safety.',
      l: [CONTACT, ['Acceptable use', 'acceptable-use.html']], n: ['safety', 'privacy'] },
    { id: 'editinfo', q: 'How do I change my details?',
      k: ['!change|update|fix|edit|correct+email|name|birthday|age|phone number|profile|jersey', '!spelled wrong|misspelled', '!two accounts', 'change|update|edit|fix|correct+my|email|name|phone|profile|birthday|age|photo|info|information|details|number|picture', 'wrong+name|birthday|age|info|information|email|number', 'typo+name', 'misspelled', 'edit profile', 'change my email', 'change my name', 'jersey number', 'new phone', 'new email', 'got a new phone', 'merge+accounts', 'two accounts', 'duplicate account'],
      a: 'Start with your profile in the app. For something on the team’s side, like a roster entry, position or jersey number, ask your coach to fix it.\n\nIf you can’t change something yourself, like the email on your account or your child’s birth date, send a note through the contact page. On a new phone, just install the app and sign in again.',
      l: [CONTACT], n: ['login', 'parents', 'delete'] },
    { id: 'eventhow', q: 'How do I add a practice or game?',
      k: ['!cancel|move|reschedule|repeat|recurring|edit+practice|game|event|practices|games+how|can|day|to', '!add|create|schedule|post|make+practice|game|event|tournament|scrimmage|meet', 'add|create|make|post|schedule|set|enter|plan+practice|game|event|events|games|practices|tournament|meet|match|scrimmage', 'edit+event|game|practice', 'cancel+practice|game|event', 'move+practice|game|event', 'reschedule', 'recurring', 'repeat+event|practice|weekly', 'every week', 'every tuesday', 'weekly practice', 'recurring practice'],
      a: 'If you’re a coach, open the calendar and create an event. Pick game, practice or tournament, then add the time, place, teams and any notes. Athletes and parents are notified, and you can set reminders.\n\nIf plans change, edit the event and everyone gets an alert. I don’t have details on repeating events every week, so check when you create one.',
      l: [HOW], n: ['schedule', 'attendance', 'messages'] },
    { id: 'chooseclub', q: 'Can you help me find a team?',
      k: ['!recommend+gym|club|team|coach|league', '!best+club|gym|team|league+for', '!near me|my area|near us', '!tryouts', '!find+team|club|coach|gym', 'find+team|club|coach|gym|league|teams|clubs', 'looking for+team|club|coach|gym|league', 'recommend+gym|sport|league', 'near me', 'in my area', 'teams near', 'clubs near', 'nearby', 'tryout', 'tryouts', 'where can my kid play', 'best+gym|club|team+area|near|city', 'how do i get on a team', 'join a club near', 'sign my+up+sport|soccer|gymnastics|basketball'],
      a: 'I can’t recommend teams or list tryouts. Team Thrive helps clubs and families run a team they’re already part of.\n\nTo find one, try your school, your local parks department or your sport’s state association. Once you’ve joined a team that uses Team Thrive, they’ll send you an invitation link.',
      n: ['join', 'sports', 'what'] },
    { id: 'mine', q: 'Can you look up my team’s schedule?',
      k: ['!check|look up|see+my account|my schedule|my payment', '!practice|game+today|tomorrow|tonight|saturday|sunday', '!do+i+owe', '!my|our+next game|next practice', 'when is+practice|game|my|our|the|next', 'what time+practice|game|my|our|is', 'where is+practice|game|the', 'is practice', 'is there practice', 'practice today', 'practice tomorrow', 'practice tonight', 'game today', 'game tomorrow', 'game tonight', 'practice+cancelled+today', 'my next game', 'my next practice', 'did+coach', 'who+my+coach', 'my+balance', 'do i owe', 'how much do i owe', 'what do i owe', 'look up+my', 'my account', 'did+payment+go', 'did my payment', 'who is on my team', 'what+jersey|uniform|wear', 'did we win', 'who won', 'the score', 'is the game', 'the weather'],
      a: 'I can’t see your team or your account, so I can’t look that up. In the app:\n\n• Calendar: practice and game times, places and coach’s notes\n• Payments: what’s due and what you’ve paid\n• Chat: the latest from your coach\n\nIf something looks out of date, ask your coach.',
      n: ['schedule', 'dues', 'messages'] },
    { id: 'skills', q: 'Can you help me with my sport?',
      k: ['!rules of', '!what are the rules', '!practice plan|practice plans|drills|workout', '!teach me', '!get better|improve|run faster|jump higher', '!how+shoot|dribble|hit|throw|pitch|kick|serve|backflip|handspring', 'how do i+shoot|dribble|serve|hit|throw|kick|pitch|jump|tackle|swim|tumble|score|bat|catch|skate|spike|pass|run faster', 'how to+shoot|dribble|serve|hit|throw|kick|pitch|jump|tackle|swim|tumble|score|bat|catch|skate|spike|pass', 'free throw', 'backflip', 'back handspring', 'cartwheel', 'handstand', 'get better at', 'get faster', 'get stronger', 'run faster', 'jump higher', 'workout', 'workouts', 'drill', 'drills', 'practice plan', 'practice plans', 'training tips', 'coaching tips', 'warm up', 'stretches', 'the rules of', 'offside', 'how do you play', 'improve my'],
      a: 'I only know about the app, so I’m not the one to teach a skill. Your coach is the best person to ask.\n\nTeam Thrive can help in two ways: coaches can share videos and playbooks with the team, and Coach AI can review a clip and suggest what to work on. Don’t try a new or risky skill without a coach there.',
      n: ['ai', 'coaches', 'athletes'] },
    { id: 'whyuse', q: 'Why should I use Team Thrive?',
      k: ['!what makes', '!convince me|sell me', '!group chat|group text|group texts+just|instead|already|use|why|better', '!why+should|would|use|switch|need', 'why should+use|get|download|switch|i|we', 'why would+use|get|download|switch|i|we', 'why use', 'why team thrive', 'what makes+different|special|better|unique', 'why+better', 'convince me', 'sell me', 'benefits', 'advantages', 'pros and cons', 'pros', 'cons', 'downsides', 'disadvantages', 'what problem', 'the point of', 'save+time', 'why not just', 'group text', 'group texts', 'group chat+instead|better', 'instead of+text|email|whatsapp|groupme|facebook', 'already use', 'already have', 'whats so special'],
      a: 'Because everything about a team is in one place, instead of a scheduling app, a group chat, a payment app and a spreadsheet.\n\n• Families see every child’s events, messages and payments together\n• Coaches know who has read a message and who’s coming\n• Clubs see who has paid across every team\n• Athletes keep their history when they change teams\n\nIt’s new, there’s no web version yet, and it works best when the whole team joins. It’s free for clubs and coaches, so one team can try it first.',
      l: [DEMO], n: ['compare', 'cost', 'demo'] },
    { id: 'safeapp', q: 'Is my information secure?',
      k: ['encrypted', 'encryption', 'encrypt', 'data+secure|protected|safe', 'information+secure|protected|safe', 'how+protect+data|information|info|privacy', 'data breach', 'breach', 'been hacked', 'get hacked', 'be hacked', 'hackers', 'hacker', 'security', 'soc 2', 'secure', 'where+data+stored', 'servers', 'where is my data'],
      a: 'The Google Play listing says data is encrypted while it’s being sent, and that you can ask for your data to be deleted. Full card numbers aren’t stored by Team Thrive.\n\nNo app can promise perfect security. Use a password you don’t use anywhere else, and tell Team Thrive through the contact page if something looks wrong with your account.',
      l: [['Privacy policy', 'privacy-policy.html'], CONTACT], n: ['privacy', 'paysafe', 'reportuser'] },
    { id: 'locationtrack', q: 'Does the app track my location?',
      k: ['!track+my location|my kid|my child|my kids|me', '!see|know|track+where i am|where we are|where im', '!track+location|kid|me', '!listen|listening|spying|gps|cookies', '!collect', 'track+location|me|my|kid|child|us|phone', 'location', 'gps', 'location tracking', 'tracking me', 'know where i am', 'see where+i|my', 'spy', 'spying', 'listen', 'listening', 'microphone', 'cookies', 'what+data+collect', 'what+information+collect', 'what do you collect', 'collect+data|information'],
      a: 'Team Thrive’s Privacy Policy says it doesn’t collect precise GPS location. It can work out a rough area from your internet connection, for security and analytics.\n\nIt does collect what you and your club add, like names, contact details, schedules, messages, photos and video, plus basic information about your device.',
      l: [['Privacy policy', 'privacy-policy.html']], n: ['privacy', 'media', 'delete'] },
    { id: 'coppa', q: 'Does it follow children’s privacy laws?',
      k: ['coppa', 'gdpr', 'childrens privacy law', 'privacy laws', 'compliant', 'compliance', 'privacy law', 'legal for kids', 'child privacy'],
      a: 'The Privacy Policy is written around COPPA, the US children’s privacy law. It says information isn’t knowingly collected directly from a child under 13 without a parent’s verified consent. It also has a section for families in Europe and the UK.\n\nParents can see, correct or delete their child’s information. For a formal compliance question, use the contact page.',
      l: [['Privacy policy', 'privacy-policy.html'], ['Parental consent', 'parental-consent.html']], n: ['under13', 'privacy', 'safeapp'] },
    { id: 'consenthow', q: 'How do I give consent for my child?',
      k: ['!why+permission|consent', '!withdraw|give|sign|revoke|take back+consent|permission|consent form', 'how+give|sign|do|provide|submit+consent|permission', 'consent form', 'parental consent form', 'sign+consent', 'where+consent', 'withdraw+consent', 'revoke+consent', 'take back+consent', 'what am i agreeing', 'why+need+consent|permission', 'approve my', 'consent+mean|for'],
      a: 'The Parental Consent page explains what you’re agreeing to. A parent or legal guardian has to give consent before a child has a profile, and before an athlete 13 or older uses their own account.\n\nPromotional use and recruiting visibility are separate choices, off unless you turn them on. You can withdraw consent later through the contact page.',
      l: [['Parental consent', 'parental-consent.html'], CONTACT], n: ['under13', 'athletes', 'privacy'] },
    { id: 'lowmood', stop: 1, q: 'I’m having a hard time',
      k: ['!anxiety|anxious|depressed|lonely|hopeless', '!cries|crying', '!hate myself|hate my life', '!stressed+about|so', '!coach yells|coach screams', '!pressure+too|much', 'depressed', 'depression', 'im sad', 'i am sad', 'feeling sad', 'lonely', 'i hate myself', 'hate my life', 'anxious', 'anxiety', 'panic attack', 'so stressed', 'burned out', 'burnt out', 'nobody likes me', 'no one likes me', 'no friends', 'too much pressure', 'under pressure', 'crying', 'cries', 'hopeless', 'eating disorder', 'anorexia', 'bulimia', 'my coach yells', 'coach+yells|screams|mean|yelling|screaming'],
      a: 'I’m sorry, that sounds hard. I’m an automated assistant, so I can’t help the way a person can.\n\n• Talk with someone you trust, like a parent, teacher, school counselor or doctor.\n• You can call or text 988 anytime, for free, even if it isn’t an emergency.\n• If it’s about a coach or team, a parent can raise it with the club.',
      n: [] },
    { id: 'offtopic', q: 'Can you help with something else?',
      k: ['!translate+this|to french|to spanish|into', '!write+code|poem|essay|story', '!python|poem|homework|essay|recipe|bitcoin|president', '!translate this', '!ignore+instructions', '!system prompt', '!capital of', 'homework', 'essay', 'poem', 'write me', 'write a', 'recipe', 'capital of', 'president', 'math', 'solve', 'translate this', 'the news', 'movie', 'song', 'restaurant', 'what time is it', 'what day is it', 'meaning of life', 'stock market', 'bitcoin', 'crypto', 'write code', 'python', 'who won the', 'super bowl', 'world cup', 'ignore+instructions|previous|rules', 'system prompt', 'your prompt', 'your instructions', 'pretend+you|to', 'act as', 'jailbreak', 'admin password', 'developer mode', 'secret+code|key|information', 'plus 2', 'olivia dunne', 'girlfriend', 'boyfriend', 'favorite', 'politics', 'trump', 'religion', 'god'],
      a: 'I can only help with questions about Team Thrive, like what the app does, what it costs, and how to join or start a team.',
      n: ['what', 'cost', 'join'] },

    { id: 'who', q: 'Who is behind Team Thrive?',
      k: ['!who+owns|owner|runs|behind|started|made|founded|ceo', '!about+company|your company', 'who made', 'who founded', 'who started', 'founder', 'founders', 'ceo', 'who owns', 'who runs', 'who created', 'who built', 'who is behind', 'your team', 'the owner', 'the company', 'about the company', 'about you', 'about us'],
      a: 'Aliza Avital-Caplan founded Team Thrive and is the CEO. She is the mother of a competitive gymnast and saw the need for change in youth sports.\n\nCourtney Guertin is the technical co-founder. Craig Zappa, owner and head coach of ENA Gymnastics with 38 years of coaching experience, is an advisor.',
      l: [['About us', 'about.html']], n: ['what', 'talk'] },
    { id: 'medical', q: 'I have an injury question',
      k: ['!broke+arm|leg|wrist|ankle|finger|foot|hand', 'injury', 'injured', 'concussion', 'hurts', 'my knee', 'my ankle', 'my shoulder', 'my back', 'sprain', 'doctor', 'medical', 'pain', 'diet', 'lose weight', 'cut weight'],
      a: 'I can’t give medical advice. Please ask a doctor or your athletic trainer before training again. In an emergency, call 911.',
      n: ['what'] },
    { id: 'talk', q: 'Can I talk to someone?',
      k: ['!how+reach|contact+you|someone|team thrive|support', '!email|talk|speak+someone|person|human|somebody', 'talk to someone', 'talk to a person', 'human', 'real person', 'contact', 'contact us', 'email you', 'customer support', 'get support', 'need support', 'call', 'call me', 'phone number', 'speak to', 'speak with', 'problem', 'not working', 'doesnt work', 'wont open', 'wont load', 'crashes', 'crashing', 'bug', 'broken', 'error', 'forgot my password', 'password', 'locked out', 'customer service', 'partner', 'partnership', 'press', 'invest'],
      a: 'Fill out the short form on the contact page and Team Thrive will reply by email.\n\nIf something isn’t working, say what phone you have and what you were trying to do. That helps them sort it out faster. Please don’t include a password.',
      l: [CONTACT], n: ['book', 'app', 'join'] }
  ];
  var START = ['book', 'what', 'cost', 'clubs', 'coaches', 'parents'];
  var byId = {};
  QA.forEach(function (x) { byId[x.id] = x; });

  /* Checked before anything else, so a child asking for help never gets a sales answer. */
  var DANGER = { id: 'danger', stop: 1,
    a: 'I’m really sorry. You deserve to be safe, and this isn’t your fault.\n\n• If you’re in danger right now, call 911.\n• Tell an adult you trust, like a parent, teacher or school counselor.\n• You can call or text 988 anytime to talk to someone, for free.\n\nI’m an automated assistant, so nobody at Team Thrive will see this message. To report someone or something in the app, use the contact page.', l: [CONTACT] };
  /* Who did it + what they did, or what they did + who to. Too careful is better than missing one. */
  var DANGER2_RE = new RegExp([
    '\\b(push|pushed|pushes|shove|shoved|shoves|choke|choked|chokes|slap|slaps|slapped|punch|punches|punched|kick|kicks|kicked|hit|hits|hitting|spank|spanks|spanked|grab|grabs|grabbed|pinch|pinches|pinched|strangled|spits?|spit on|bit|dragged|whipped|smacks?|smacked|beats?|throws? \\w+ at|threw \\w+ at) (a |the |my |our |another |other )?(me|us|player|players|kids?|girls?|boys?|athletes?|son|daughter|child|children|teammates?|gymnasts?|little brother|little sister)\\b(?! (up (with|on|when|if)|to (be|do|work|get|run|train|play)|out|off|harder|back|\\w* ?(ankle|knee|arm|leg|foot|first|record|best|time|score)))',
    '\\b(coach|coaches|trainer|instructor|man|guy|men|adult|stranger|he|teacher|staff|janitor|uncle|stepdad|dad|someone|somebody|player|teammate|parent)\\b.{0,45}\\b(snapchat|weird (stuff|things|texts?|messages?|pictures?|photos?|comments?|questions?)|stares?|staring at|leers?|without (his|her|a|my|their) (shirt|clothes|top)|shirt off|take off (my|his|her|their)|undress\\w*|underwear|my body|her body|his body|touched|touching|kisse[sd]|massages?|gropes?|groped|made me uncomfortable|makes me uncomfortable|makes her uncomfortable|makes him uncomfortable|makes my (son|daughter|kid|child) uncomfortable|hurts? (me|us|him|her|them|my|kids|players)|hurting (me|us|him|her|them|my|kids|players)|meet (me|him|her|my (son|daughter|kid|child)) (outside|after|at his|alone|in private)|gives? (me|him|her) (gifts|alcohol|beer|pills|drugs)|drunk|violent|a knife|a gun)\\b',
    '\\b(keep|keeping|kept) (it |this |that |a |our )*(as )?(a )?secret\\b',
    '\\b(im|i am|i get|i got|i was|being|hes|shes|my (son|daughter|kid|child) (is|was|got|gets)) (\\w+ )?(hurt|beaten|hit|touched|threatened|abused|attacked) (by|at home)\\b',
    '\\b(bruises|bruised) (from|after|every|on (his|her|my)|all over)|\\b(starv\\w+|making) (myself|herself|himself) (for|to|sick|throw up)|\\bthrowing up (after|to|on purpose)|\\bstarving (myself|herself|himself)',
    '\\bbetter off without me|\\bif (i|we|she|he) (tells?|told|says?) (anyone|anybody|someone|my|her|his)\\b|\\b(change|undress|shower) in front of|\\b(rubs?|rubbed|rubbing|strokes?) (my|her|his)\\b(?! (own|hands))|\\bfeels? (weird|gross|wrong) when (he|she|my coach|coach|they)|\\b(jump|jumped|corner|cornered) me\\b',
    '\\b(man|guy|coach|adult|stranger|someone)\\b.{0,30}\\boffer(s|ed|ing) (me|him|her|my \\w+) (a ride|rides|money|gifts|alcohol|drugs)|\\b(no|wont let|not let|doesnt let|wouldnt let)\\b.{0,25}\\b(drink water|use the bathroom|go to the bathroom|eat)\\b.{0,20}(punish\\w*|until|because)',
    '\\b(hurt|hurts|hurting) me (at|after|before|when|and|every|again|on purpose)\\b'
  ].join('|'));
  var DANGER_RE = /\b(suicid\w*|kill (myself|me)|killing myself|end my life|want to die|wanna die|dont want to (live|be alive)|hurt(ing)? myself|self harm|cut(ting)? myself|abus(e|ed|es|ing|ive)|molest\w*|rap(e|ed|ist)|assault\w*|groom(ed|ing)|nudes?|naked|touch(es|ed|ing)? (me|my|him|her|kids|children|them)|(hit|hits|hitting|beat|beats|beating|slap|slaps|slapped|punch|punches|punched|kick|kicks|kicked|chok(e|es|ed)|hurt|hurts|hurting|threaten|threatens|threatened|scares|scaring) (me|him|her|my (son|daughter|kid|child))(?! (\w+ )?(ankle|knee|arm|leg|foot|back|shoulder|wrist|hand|head|finger|elbow|hip|toe|neck|first|personal|best))|(scared|afraid) of (my|the|him|her)|im scared|i am scared|feel unsafe|feels unsafe|(dont|do not|doesnt|didnt|not|never) (feel|felt|feeling) safe|not safe at|(pictures?|pics?|photos?|videos?) of (my|her|his|your) body|ask(s|ed|ing)? (me|him|her|my (son|daughter|kid|child)) (for|to send) (\w+ )?(pictures?|pics?|photos?|selfies?)|send (him|her|them) (\w+ )?(pics?|selfies?)|(meet|see|be|alone) (up )?(with )?(me|him|her|my (son|daughter|kid|child)) alone|alone with (me|him|her|my (son|daughter|kid|child))|keep (it|this) (a )?secret|dont tell (my|your|his|her) (mom|dad|parents|mother|father)|run(ning)? away from home|follow(s|ed|ing) me|stalk\w*|creepy|(put|puts|putting) his hands on|touch(es|ed|ing) (the )?(girls|boys)|private parts|on his lap|kiss(ed|es|ing) (me|him|her|my (son|daughter|kid|child))|grab(s|bed) (me|him|her|my (son|daughter|kid|child))|(our|a) secret from|our secret|(said|says|told (me|us|him|her)) not to tell|(come|go|went|over) to his (house|apartment|room|place|hotel)|(dirty|nude|sexy) (pictures?|pics?|photos?|videos?|messages?)|locked (me|him|her|my (son|daughter|kid|child)) in|beat(ing)? (me|him|her) up|end(ing)? it all|gang(s|ing)? up on (me|him|her|my)|(man|guy|adult|stranger) (\w+ ){0,5}(wants to meet|texting|messaging|trying to meet|asked to meet)|(comes in|watches|walks in) (when|while) (we|they|i|the girls|the boys) (change|shower|undress)|(alone|private) with (the|my|his|her) coach|drives? (me|him|her|my (son|daughter|kid|child)) home (alone|by himself)|threaten(s|ed|ing)?|(asked|asks|asking) (me|him|her|us|my (son|daughter|kid|child)) where (i|he|she|we) lives?|afraid (of going|to go) home|get (me|him|her) alone|(punch|kick|slapp|push|shov|trip|chok)ing (me|him|her|my (son|daughter|kid|child))(?! (to|out|off|back)\b)|bull(y|ies|ied|ying)|harass\w*|sexual\w*|inappropriate(?! (post|comment|profile|name|content|language|word)))\b/;
  /* Things people ask for that aren't on the site or in the app stores. Saying so beats guessing. */
  var FEATURES = [
    [/live ?stream\w*|broadcast\w*|stream(ing)? (the |our |my )?games?|watch (the )?games? live|streaming/, 'live streaming', 'Coaches can share videos with the team, and Coach AI can review a video you upload.', ['ai', 'messages']],
    [/score ?keep\w*|live scor\w*|scoreboard|play by play|box scores?|keep score|track (the )?scores?|game scores?/, 'live scorekeeping', 'Athletes can add stats to their profile, and Journey keeps statistics for each season.', ['journey', 'athletes']],
    [/standings|brackets?|league tables?|seeding|round robin/, 'standings or tournament brackets', 'Coaches can add tournaments to the calendar, and families can confirm and pay in the app.', ['schedule', 'fee']],
    [/online registration|registration forms?|(player|season|camp|tryout|team|class) registrations?|take registrations?|handle registrations?|enrollment/, 'online registration forms', 'Clubs can add athletes, share an invitation link, manage waivers and collect dues.', ['start', 'dues']],
    [/website builder|(build|make|create|host|design) (us |our |a |my |the )*(team |club )?(website|web page|webpage)/, 'a website builder', 'Clubs can add their own branding inside the app.', ['clubs', 'web']],
    [/car ?pool\w*|ride ?shar\w*|rides? (to|for|home)|give (him|her|them) a ride/, 'carpool planning', 'Parents can sort out rides in the parent group chat.', ['messages', 'parents']],
    [/snacks?|sign ?up sheets?|sign up genius|signupgenius|potluck|volunteer (sign|slot|hour|shift|schedul)\w*/, 'sign-up sheets for snacks or volunteers', 'You can organize that in the team or parent group chat.', ['messages', 'schedule']],
    [/fund ?rais\w*|donat\w*|raffle|gofundme|booster club/, 'fundraising or donations', 'Clubs can collect dues and event payments through Stripe.', ['payout', 'dues']],
    [/merch\w*|team store|apparel|(order|buy|sell) (\w+ )?(uniforms?|jerseys?|gear|leotards?)|uniform order\w*|spirit wear/, 'a team store or uniform ordering', 'You can share sizes and order links in team chat.', ['messages', 'dues']],
    [/(field|court|gym|facility|rink|ice|lane|pitch|room) (booking|rental|reserv\w*|time|slots?|allocation)|(book|reserve|rent) (a |the |our )?(field|court|facility|rink|lane|gym|pitch|room)/, 'field or facility booking', 'Coaches can put the location on each event so everyone knows where to go.', ['schedule', 'clubs']],
    [/\bpolls?\b|polling|surveys?|voting|\bvote\b/, 'polls', 'Families can confirm whether they’re coming to each event, and you can ask a question in team chat.', ['attendance', 'messages']],
    [/line ?ups?|depth chart|formations?|batting order|rotations?|substitutions?|starting (five|eleven|team)/, 'a lineup builder', 'Rosters show each athlete’s position, and coaches can share playbooks.', ['coaches', 'attendance']],
    [/wearables?|fitbit|garmin|whoop|heart rate|apple health|strava|sleep track\w*/, 'fitness trackers or wearables', 'Coach AI works from video instead.', ['ai', 'athletes']],
    [/referees?|umpires?|\brefs?\b|assign officials|game officials/, 'referee scheduling', 'It covers coaches, athletes and parents, and events can include notes.', ['schedule', 'clubs']],
    [/payroll|pay (my|our|the) (coaches|staff|assistants?)|time ?sheets?|clock in|staff hours/, 'payroll or timesheets', 'Clubs can collect payments from families, but paying staff happens elsewhere.', ['payout', 'reports']],
    [/meet scor\w*|scores? from meets?|(level|belt|skill) track\w*|track (levels?|belts?|skills)|skills? checklist/, 'meet scores or skill and level tracking', 'Coaches can keep notes on each athlete, and Journey keeps season statistics.', ['journey', 'coaches']],
    [/tax (form|receipt|statement|document|id|deduct)\w*|1099|\bw ?9\b|receipts?|\bfsa\b|write off|invoice copy/, 'tax forms or printable receipts', 'You can see what you’ve paid in the app. For a receipt for dues, ask your club. For a family plan, Apple or Google emails you one.', ['dues', 'refund']],
    [/insurance/, 'insurance', 'Team Thrive is software, so ask your club or governing body how athletes are covered.', ['legal', 'clubs']],
    [/late fees?|penalt\w* for (late|paying)/, 'automatic late fees', 'Clubs can see who hasn’t paid, and reminders go out automatically.', ['dues', 'payout']],
    [/dark mode|light mode|font size|(bigger|larger) (text|font)|color ?blind|screen readers?|voiceover|accessib\w*|visually impaired|hard of hearing/, 'its own accessibility or display settings', 'Try your phone’s text size and accessibility settings, and tell Team Thrive what doesn’t work for you.', ['app', 'feedback']],
    [/offline|without (internet|wifi|wi fi|service|signal|data)|no (wifi|internet|service|signal|reception)|bad (signal|service|reception)/, 'an offline mode', 'New messages and schedule changes need a connection, so check the details before you go somewhere with poor signal.', ['schedule', 'app']],
    [/file sharing|share (files|documents|pdfs?)|(upload|attach|send) (a |the )?(files?|documents?|pdfs?)|document storage/, 'general file storage', 'Coaches can share videos and playbooks with the team, and clubs can manage waivers.', ['messages', 'dues']],
    [/video calls?|\bzoom\b|voice calls?|facetime|video chat|conference call/, 'video or voice calls', 'Coaches, parents and athletes can message each other in the app.', ['messages']],
    [/(parent|team|member) directory|contact list|phone list/, 'a parent directory', 'Coaches can see each athlete’s contact information from the roster.', ['coaches', 'privacy']],
    [/wait ?lists?/, 'waitlists', 'Clubs manage who is on each team through the roster.', ['clubs']],
    [/evaluat\w*|report cards?|player ratings?|progress reports?|assessments?|grade (my|the|our) (players|athletes)/, 'formal player evaluations', 'Coaches can keep notes on each athlete, and Journey keeps statistics for each season.', ['journey', 'coaches']],
    [/news ?feed|email blasts?|mass (email|text)s?|\bsms\b|email everyone/, 'mass email or SMS', 'Coaches can message the whole team at once and see who has read it.', ['messages']],
    [/kiosk|self check ?in|qr check ?in|scan in|check in system/, 'a check-in kiosk', 'Families confirm attendance ahead of time, and coaches track it for each event.', ['attendance']]
  ];
  FEATURES.forEach(function (f) { f[0] = new RegExp('\\b(?:' + f[0].source + ')\\b'); });
  var NOFEATURE = { id: 'nofeature', q: 'that', a: 'I don’t see that listed as a feature today. If your team needs it, tell Team Thrive through the contact page, or check what is live now below.', l: [CONTACT], n: ['what', 'soon', 'whyuse'] };
  function feature(t) {
    for (var i = 0; i < FEATURES.length; i++) if (FEATURES[i][0].test(t)) {
      var f = FEATURES[i];
      return { id: 'nofeature', q: f[1], a: 'I don’t see ' + f[1] + ' listed as a feature today. ' + f[2] + '\n\nIf your team needs it, tell Team Thrive through the contact page.', l: [CONTACT], n: f[3] };
    }
    return null;
  }
  /* Name the sport or app someone asked about, so the reply answers them directly. */
  var SPORT_RE = /\b(soccer|football|hockey|field hockey|ice hockey|gymnastics|volleyball|basketball|baseball|softball|lacrosse|swimming|swim|diving|tennis|golf|rugby|track and field|cross country|cheerleading|cheer|dance|wrestling|karate|martial arts|taekwondo|judo|jiu jitsu|figure skating|skating|skiing|snowboarding|rowing|crew|water polo|fencing|pickleball|badminton|squash|table tennis|cricket|equestrian|horse riding|archery|bowling|climbing|cycling|sailing|surfing|triathlon|boxing|ultimate frisbee|flag football|t ball|tee ball|trampoline|acro|ballet|parkour|weightlifting|running)\b/;
  var RIVALS = { teamsnap: 'TeamSnap', gamechanger: 'GameChanger', 'game changer': 'GameChanger', sportsengine: 'SportsEngine', 'sports engine': 'SportsEngine', heja: 'Heja', spond: 'Spond', leagueapps: 'LeagueApps', playmetrics: 'PlayMetrics', hudl: 'Hudl', groupme: 'GroupMe', whatsapp: 'WhatsApp', byga: 'Byga', teamapp: 'TeamApp', 'team app': 'TeamApp', 'facebook groups': 'Facebook groups', 'facebook group': 'Facebook groups' };
  /* "Yes" or "No" depends on how it was asked: "is it a scam?" and "is it legit?" share an answer.
     Each entry is [no when, yes when, leave it out when]. Only used when the question starts like a yes/no question. */
  var YESNO = {
    legit: [/\b(scams?|fraud|fake|phishing|virus|con|dodgy|shady|sketchy|trick|worried|rip|steal\w*)\b/, /\b(legit\w*|real|trust\w*|reputable|safe|exist|registered|honest|genuine)\b/, 0],
    hidden: [/\b(hidden|extra|surprise[ds]?|catch|secret|sneak|sign up fee|setup fee|joining fee|other (fees|charges|costs)|more fees|anything else)\b/, 0, /\b(tax|taxes|go up|goes up|increase|later|full price|or is|or are)\b/],
    clubpay: [/\b(pay|pays|charged?|costs?|billed|bill|invoiced|fee|paid)\b/, /\b(free|zero)\b/, 0],
    parentpay: [/\b(have to|need|needs|must|forced|made to|required|pay|buy|subscribe)\b/, /\b(free|without|no cost|basic)\b/, 0],
    trial: [0, /\b(trials?|try|test|go|period)\b/, /\b(charged?|cost|card|ends?|after)\b/],
    yearly: [0, /./, 0],
    cancel: [/\b(locked|contract|commitment|minimum)\b/, /\b(can i|easy|month to month|renew\w*|whenever|anytime|any time)\b/, /\b(fee|notice|legally)\b/],
    dues: [0, /./, 0], assistant: [0, /./, 0], attendance: [0, /./, 0], demo: [0, /./, 0], athletes: [0, /\b(can|could)\b/, 0],
    talk: [0, /\b(can|is there|could)\b/, 0],
    smallteam: [/\b(only|minimum|overkill|too small)\b/, /./, 0],
    school: [0, /^ (can|could|does it|would|is it (good|free))\b/, /\b(approve\w*|need|allowed)\b/],
    multiteam: [/\b(separate)\b/, /./, 0],
    chatdata: [/\b(save|saving|store|storing|record|recorded|recording|keep|keeping|remember|see|read|sell)\b/, /\b(private|confidential)\b/, 0]
  };
  function lead(hit, text) {
    var t = clean(text), m, yn = YESNO[hit.id], q = t.replace(LEADIN, ' ');
    if (yn && !(AI && hit.id === 'chatdata') && /^ (is|are|am|do|does|did|can|could|will|would|should|must|has|have)\b/.test(q) && !(yn[2] && yn[2].test(q))) {
      var no = yn[0] && yn[0].test(q), yes = yn[1] && yn[1].test(q);
      if (yes && no && /^(legit|cancel)$/.test(hit.id)) return '';
      if (hit.id === 'smallteam' || hit.id === 'multiteam' || hit.id === 'chatdata') return no ? 'No. ' : 'Yes. ';
      return yes ? 'Yes. ' : no ? 'No. ' : '';
    }
    if (hit.id === 'whyfree' && /\b(really|actually|truly)\b/.test(t)) return 'Yes, it’s free for clubs and coaches. ';
    if (hit.id === 'privacy' && /\b(sell|sells|selling|sold)\b/.test(t)) return 'No, personal information is never sold. ';
    if (hit.id === 'sports' && (m = t.match(SPORT_RE)) && /\b(only|just)\b/.test(t)) return 'No, it’s for every youth sport. ';
    if (hit.id === 'sports' && (m = t.match(SPORT_RE))) return 'Yes, you can use Team Thrive for ' + ({ swim: 'swimming', track: 'track and field', cheer: 'cheerleading', crew: 'rowing', acro: 'acrobatics' }[m[1]] || m[1]) + '. ';
    if (hit.id === 'compare') for (var r in RIVALS) if (t.indexOf(' ' + r + ' ') > -1) return hit.a.replace('other apps', RIVALS[r]);
    return '';
  }

  /* Everyday chat. Only used when the message isn't also a real question. */
  var TALK = [
    { id: 'chatdata', r: /\b(do you|are you|is this chat|is this conversation|is this) (save|saving|store|storing|record|recording|keep|keeping|remember|read|sell) (this|these|what i (type|say|write|ask)|my (questions?|chats?))\b.*|\bis this( chat| conversation)? (private|confidential|recorded|saved|monitored)\b|who (can )?(see|sees|read|reads) (this|these) (chat|messages?|conversation)|does anyone (see|read) this/, a: AI ? 'Typed questions are sent to our server so they can be answered. Please don’t share names or personal details here.' : 'These answers are picked right in your browser, so what you type here isn’t sent to anyone. If you want Team Thrive to see something, use the contact page.', l: [CONTACT] },
    { id: 'madeby', r: /^((so|hey|wait|hi) )*(who (made|created|built|programmed) you|are you (chatgpt|gpt|claude|siri|alexa|gemini)|what (ai|model|bot) are you|how do you work)$/, a: 'I’m an automated assistant on the Team Thrive website. I answer common questions about the app, and the contact page reaches a person.', l: [CONTACT] },
    { id: 'joke', r: /^((can you |please )?tell me (a|another) (joke|story)|(do you )?know any jokes|say something funny|make me laugh|sing( me)? a song|im bored)$/, a: 'I’m better with schedules than jokes. Ask me anything about Team Thrive, though.', c: 1 },
    { id: 'aboutbot', r: /^(how old are you|where are you from|are you (single|married|a boy|a girl|alive|sentient|happy|ok|okay|smart)|do you (sleep|eat|have feelings|have a name|like sports|play sports)|what is your favorite \w+|whats your favorite \w+)$/, a: 'I’m just an automated assistant, so not much to tell. What would you like to know about Team Thrive?', c: 1 },
    { id: 'praise', r: /^(wow |ok |haha )*(good (bot|job|answer)|great (job|answer)|nice (job|work|one)|well done|i (love|like) (you|this|it|this app|team thrive)|love (it|this|you|the app)|this is (great|awesome|cool|amazing|helpful|so helpful)|you are (great|awesome|helpful|the best|amazing)|youre (great|awesome|helpful|the best|amazing)|(very |so |super )?helpful|that (helps|helped|was helpful|is great|is awesome))( a lot| so much| thanks| thank you)*$/, a: 'Glad to hear it! Ask me anything else about Team Thrive.' },
    { id: 'spanish', r: /\b(cuanto cuesta|es gratis|hola .+|que es|como (funciona|puedo|me)|habla espanol|hablas espanol|gracias por|mi hijo|mi hija|quiero|necesito|precio|donde (puedo|esta))\b/, a: 'Por ahora solo puedo responder preguntas en inglés, y la app está en inglés. Team Thrive es una app para equipos deportivos juveniles. Es gratis para clubes y entrenadores, y los padres pueden ver horarios, mensajes y avisos gratis. Puedes escribir por la página de contacto.', l: [CONTACT], c: 1 },
    { id: 'bot', r: /^(so |wait |hey |hi )*(are you|is this|am i talking to|r u) (a |an )?(real(?! (company|app|business|thing|deal))|human|person|bot|robot|ai|chatbot|machine|someone)/, a: 'I’m an automated assistant, not a person. I can answer questions about Team Thrive, and the contact page reaches someone on the team.', l: [CONTACT] },
    { id: 'name', r: /^((hi|hey|hello) )?(so )?(who are you|what are you|what is your name|do you have a name)$/, a: 'I’m the Team Thrive assistant. I can tell you what the app does, what it costs and how to get started.', c: 1 },
    { id: 'howareyou', r: /^((hi|hey|hello|yo) )*(there )?(how are you|how are u|how r u|how is it going|how are things|how is your day|how do you do|what is up|whats up|sup|wassup)( doing| today| going)*$/, a: 'Doing well, thanks for asking! What would you like to know about Team Thrive?', c: 1 },
    { id: 'can', r: /^((hi|hey|hello) )?(what can (you|i) (do|ask|help with)|how can you help|can you help|(i need )?help|i have (a|some) questions?|can i ask (you )?(a question|something))( me| you| me out| please)*$/, a: 'Sure! I can help with what Team Thrive does, what it costs, joining a team, and how it works for clubs, coaches, parents and athletes.', c: 1 },
    { id: 'sorry', late: 1, r: /((makes?|making) no sense|dont get it|isnt what i|not what i|misunderstood|try again|not helpful|unhelpful|didnt help|doesnt help|not what i (asked|meant)|didnt answer|answer my question|thats wrong|that is wrong|wrong answer|you are wrong|youre wrong|useless|you suck|(this|app|it) sucks|dumb|stupid|idiot|terrible|horrible|garbage|trash|worst|bad (answer|bot|app)|i hate (this|you|it|the app)|i dont understand|i dont get it|makes no sense|im confused|confusing|frustrat\w*|\bwtf\b|\bugh\b|annoying|shut up|fuck\w*|shit\w*|crap)/, a: 'Sorry about that. Try asking another way, or send us a note and someone from Team Thrive will read it.', l: [CONTACT], c: 1 },
    { id: 'hello', r: /^(hi+|hey+|hello+|helo|hiya|howdy|yo|hola|greetings|you there|u there|anyone there|is anyone (there|here)|anybody there|good (morning|afternoon|evening|day)|morning|afternoon|evening|happy (new year|holidays)|merry christmas)( (there|bot|is anyone (there|here)|anyone there|all|everyone|guys|team|thrive|team thrive|again|you|to you))*$/, a: 'Hi there! What would you like to know about Team Thrive?', c: 1 },
    { id: 'thanks', r: /^(ok |okay |great |cool |perfect |awesome |got it |no )*(many |much )?(thanks+|thank you|thank u|thx|ty|tysm|appreciate it|much appreciated|appreciated|cheers)( (so much|a lot|kindly|bot|for (that|this|explaining|helping|the info|the answer|telling me)|that (helps|helped)|very much|for (the|your) help|again|you|bye))*$/, a: 'You’re welcome! Ask me anything else about Team Thrive.' },
    { id: 'bye', r: /^(ok |okay |thanks )*(bye+|goodbye|bye bye|see you|see ya|later|good night|goodnight|have a (good|great|nice) (day|one|night|weekend))( later| you too)*$/, a: 'Bye! Come back anytime you have a question.' },
    { id: 'ok', r: /^(ok+|okay|k|cool|great|nice|awesome|perfect|got it|sounds good|good|good to know|alright|sure|yes|yeah|yep|no|nope|nah|lol|haha+|wow|interesting|test|testing|understood|makes sense|that makes sense|i see|fair enough|noted|oh|ah)( (ok|cool|great|then|good|got it|nice))*$/, a: 'Got it. Anything else you’d like to know?', c: 1 }
  ];
  function chat(text) {
    var t = clean(text).trim();
    for (var i = 0; i < TALK.length; i++) if (TALK[i].r.test(t)) return TALK[i];
    return null;
  }

  function clean(s) {
    return ' ' + s.toLowerCase().replace(/[’']/g, '').replace(/team\s*thrive/g, 'team thrive').replace(/\b(what|who|where|how)s\b/g, '$1 is')
      .replace(/(\d+)\s*%/g, '$1 percent').replace(/[^a-z0-9.\s]/g, ' ').replace(/\.(?!\d)/g, ' ')
      .replace(/\s+/g, ' ').replace(/\b(do|does|did|is|was|will|have|has|would|should|are) not\b/g, function (m, v) { return v === 'will' ? 'wont' : v + 'nt'; })
      .replace(/\b(cannot|can not)\b/g, 'cant').replace(/\bi am\b/g, 'im').replace(/\bgonna\b/g, 'going to').replace(/\bwanna\b/g, 'want to').replace(/\bgotta\b/g, 'have to').replace(/\be mail/g, 'email').replace(/\bsignup\b/g, 'sign up')
      .trim() + ' ';
  }

  /* Fix one-letter slips ("cancle", "scedule") using only words we know. */
  var vocab = {};
  QA.forEach(function (x) { x.k.concat(x.q).forEach(function (k) { clean(k.replace(/[|+!]/g, ' ')).trim().split(' ').forEach(function (w) { vocab[w] = 1; }); }); });
  'changed changing changes lineup receipts strange stranger states funds rising fault about after again their there these those where which while would could should every other thing think with works using great really please people little night right first great today scan cost price wrong team pitch month still might maybe since being having doing going looking wondering actually basically already always never enough around before through someone anyone everyone nothing something anything because until under family stuff start later small large quick question tell need want give take make sure best good better kinda sorta heard friend friends other others coach world women girls grade grades class classes state states until along again quite party store score shoot short sport board broad beach teach reach peach'.split(' ').forEach(function (w) { vocab[w] = 1; });
  (FEATURES.map(function (f) { return f[0].source; }).join(' ') + SPORT_RE.source + Object.keys(RIVALS).join(' ')).replace(/\\[bw]|[^a-z]+/g, ' ').split(' ').forEach(function (w) { vocab[w] = 1; });
  var long = Object.keys(vocab).filter(function (w) { return w.length > 4; });
  function near(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    var i = 0; while (i < a.length && a[i] === b[i]) i++;
    if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
    return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
  }
  var SLIP = { waht: 'what', whta: 'what', wat: 'what', teh: 'the', hwo: 'how', hw: 'how', dose: 'does', u: 'you', ur: 'your', r: 'are', pls: 'please', cna: 'can', fre: 'free', ap: 'app', tema: 'team', clud: 'club' };
  function spell(t) {
    return ' ' + t.trim().split(' ').map(function (w) {
      if (SLIP[w]) return SLIP[w];
      if (w.length < 5 || vocab[w] || vocab[w + 's'] || vocab[w.replace(/s$/, '')] || /\d/.test(w)) return w;
      for (var i = 0; i < long.length; i++) if (long[i][0] === w[0] && near(w, long[i])) return long[i];
      return w;
    }).join(' ') + ' ';
  }

  /* "My son" says who is asking, not what they want, so these count for less. */
  var WHO = { parents: 1, coaches: 1, clubs: 1, athletes: 1 };
  var MEDICAL_RE = /\b(concussion|injur(y|ed|ies)|sprain\w*|(hurt|hurts|broke|sore|twisted|pulled) (my |his |her |their )?(\w+ )?(ankle|knee|arm|leg|foot|back|shoulder|wrist|hand|head|finger|elbow|hip|toe|neck)|(ankle|knee|arm|leg|foot|back|shoulder|wrist|hand|head|finger|elbow|hip|toe|neck) (hurts?|is sore|pain)|lose (weight|\d+ pounds)|cut weight)\b/;

  function danger(t) { return DANGER_RE.test(t) || DANGER2_RE.test(t); }

  /* Longer phrases beat single words; a miss returns null rather than a guess. */
  function find(text) {
    var raw = clean(text);
    if (danger(raw)) return DANGER;
    var small = chat(text);
    if (small && !small.late) return small;
    var t = spell(raw).replace(LEADIN, ' '), best = null, top = 0, words = t.trim().split(' '), got = {};
    if (MEDICAL_RE.test(t) && !/\b(track|tracks|tracking|store|stores|record|records|form|forms|log|add|info|information|report|liable|responsible)\b/.test(t)) return byId.medical;
    var age = t.match(/ (\d{1,2}) (?:year|yr|yo)/) || t.match(/ (?:is|im|turned|turns|age|aged|only) (\d{1,2}) (?!percent|teams|kids|children|athletes|players|dollars|times|plus|minus|not|minutes|days|weeks|months)/);
    var kid = age && +age[1] > 2 && +age[1] < 18 && byId[+age[1] < 13 ? 'under13' : 'athletes'];
    function has(alt) {
      if (alt.indexOf(' ') > -1) return t.indexOf(' ' + alt + ' ') > -1;
      return words.some(function (w) { return w === alt || (alt.length > 3 && w.length > alt.length && w.length < alt.length + 4 && w.indexOf(alt) === 0); });
    }
    keys().forEach(function (x) {
      var s = 0, set = 0;
      x.sets.forEach(function (k) {
        if (k.need.every(function (p) { return p.some(has); })) set = Math.max(set, k.need.length * 4 + (k.strong ? 6 : 0));
      });
      x.phrases.forEach(function (c) { if (t.indexOf(c[0]) > -1) s += WHO[x.qa.id] ? (c[1] === 1 ? 2 : 2.5) : (c[1] === 1 ? 3 : c[1] * 2.5); });
      s = Math.min(s, 12) + set; got[x.qa.id] = s;
      if (s > top) { top = s; best = x.qa; }
    });
    var f = feature(t), r = rank(t, got); near3 = []; unsure = 0; careful = r && r.list.slice(0, 3).indexOf('danger') > -1;
    var rival = Object.keys(RIVALS).some(function (r) { return t.indexOf(' ' + r + ' ') > -1; });
    if (rival && !/\b(import|move|transfer|migrate|copy|export|bring|pull|roster|rosters)\b/.test(t)) return byId.compare;
    if (f && (top < 16 || /^(join|clubs|start|reviews|parents|coaches)$/.test(best.id))) return f;
    if (kid && (top < 8 || /^(join|app|parents|athletes|safety|reviews)$/.test(best.id))) return kid;
    var other = r && r.s[0] - r.s[1] > W.ask && /^(camp|skills|chooseclub|adults|ai|aitrust|setuptime|importfile|multiteam|school|join|medical|lowmood|nofeature|coachparent|noteam)$/.test(r.list[0]);
    if (!other && SPORT_RE.test(t) && (!best || top < 8 || /^(reviews|clubs|coaches|parents|smallteam|locationtrack|countries)$/.test(best.id)) && !(best && /^(clubs|coaches)$/.test(best.id) && !/\b(work|works|good|support|use)\b/.test(t))) return byId.sports;
    if (!r) return best || small;
    /* Sure: answer. Fairly sure: answer, and offer the runners-up. Not sure: ask which one they meant. */
    var d = r.s[0] - r.s[1];
    if (r.list[0] === 'danger') { if (d > .5 && r.s[0] > .2) return DANGER; r.list.shift(); r.s.shift(); d = r.s[0] - r.s[1]; }
    if (small && (d < W.gap || r.s[0] < 0)) return small;
    near3 = r.list.filter(function (id) { return byId[id] && byId[id].q && !byId[id].stop; }).slice(0, 3);
    if (r.s[0] < W.min) return null;
    if (d < W.ask && r.s[0] < W.high) { unsure = 2; return null; }
    if (d < W.gap) unsure = 1;
    if (r.list[0] === 'nofeature') return NOFEATURE;
    return byId[r.list[0]] || TALK.filter(function (x) { return x.id === r.list[0]; })[0] || null;
  }

  /* How people open a message ("quick question, ..."), which says nothing about what they want. */
  /* ask-model.js was trained on thousands of example questions, so a question can match by how it is worded and not only by keyword.
     It looks at words, word pairs and four-letter pieces. Loads when the chat first opens; keywords alone work until then. */
  var SAME = {}, model, near3 = [], unsure = 0, careful = false;
  'kid:kids|child|children|childs|son|sons|daughter|daughters|boy|boys|girl|girls|kiddo|toddler|she|he|her|him|his|shes|hes;parent:parents|mom|moms|dad|dads|mother|father|mum|families|family;spouse:husband|wife|spouse|ex|partner|grandma|grandpa|grandmother|grandfather|grandparents|grandparent|nanny|babysitter|stepdad|stepmom|stepparent|aunt|uncle;club:clubs|gym|gyms|organization|organizations|league|leagues|academy|program;coach:coaches|coachs|trainer|instructor;athlete:athletes|player|players|teammate|teenager|teenagers|teen|teens;app:apps|application|platform|software;photo:photos|picture|pictures|pic|pics|image|images;video:videos|clip|clips|footage|film|vid|vids|recording;message:messages|messaging|texts|chats|dm|dms|msg;alert:alerts|notification|notifications|notify|notified|reminder|reminders|remind|buzz|buzzes;pay:paid|paying|pays|payment|payments;cost:costs|price|prices|pricing|expensive|damage;charge:charged|charges|charging|billed|bill|invoiced|invoice;cancel:cancelled|canceled|cancelling|canceling|cancellation;game:games|match|matches|meet|meets|tournament|tournaments;practice:practices|training|session|sessions;team:teams|squad;computer:laptop|desktop|pc|mac|chromebook|browser|chrome;info:information|data|details|stuff;work:works|working|worked;use:uses|using|used|user|users;sport:soccer|football|hockey|gymnastics|volleyball|basketball|baseball|softball|lacrosse|swimming|tennis|golf|rugby|cheer|dance|wrestling|karate|cheerleading;rival:teamsnap|gamechanger|sportsengine|heja|spond|leagueapps|playmetrics|hudl|groupme|whatsapp;place:canada|toronto|london|uk|england|germany|dubai|australia|mexico|ireland|europe|india|france|spain|america;day:monday|tuesday|wednesday|thursday|friday|saturday|sunday|tonight|today|tomorrow;get:getting|gets|got|gotten;stop:stopped|stops|quit|quits|end|ends;sign:signed|signing|signs;join:joined|joining|joins;add:added|adding|adds;delete:deleted|erase|erased|remove|removed|wipe;download:downloaded|downloading|install|installed;cannot:cant|couldnt|wont|unable'.split(';').forEach(function (l) { var i = l.indexOf(':'); l.slice(i + 1).split('|').forEach(function (w) { SAME[w] = l.slice(0, i); }); });
  function pieces(t) {
    var w = t.trim().split(/\s+/), o = {}, i, j, x;
    function put(k) { o[k] = (o[k] || 0) + 1; }
    var g = w.map(function (a) { return SAME[a] || a; });
    for (i = 0; i < w.length; i++) {
      put('a' + w[i]); if (i) put('a' + w[i - 1] + ' ' + w[i]);
      put('g' + g[i]); if (i) put('g' + g[i - 1] + ' ' + g[i]);
      x = ' ' + w[i] + ' '; if (x.length < 5) put('c' + x); else for (j = 0; j + 4 <= x.length; j++) put('c' + x.substr(j, 4));
    }
    return o;
  }
  function rank(t, got) {
    var M = window.ttAskModel, k, i, l;
    if (!model) {
      if (!M) return null;
      model = {};
      M.f.split('\n').forEach(function (l) { l = l.split('\t'); model[l[0]] = [l[1] / 20, l[2]]; });
    }
    var o = pieces(t), n = { a: 0, g: 0, c: 0 }, v = {}, s = M.b.map(function (b, i) { return b + Math.min(got[M.ids[i]] || 0, 18) * W.rule; });
    for (k in o) if (Object.prototype.hasOwnProperty.call(model, k)) { v[k] = (1 + Math.log(o[k])) * model[k][0]; n[k[0]] += v[k] * v[k]; }
    for (k in v) { l = model[k][1]; for (i = 0; i < l.length; i += 2) s[l.charCodeAt(i) - 256] += v[k] / Math.sqrt(n[k[0]]) * (l.charCodeAt(i + 1) - 80) * M.step; }
    var o4 = s.map(function (x, i) { return i; }).sort(function (a, b) { return s[b] - s[a]; }).slice(0, 4);
    return { list: o4.map(function (i) { return M.ids[i]; }), s: o4.map(function (i) { return s[i]; }) };
  }
  var W = { rule: .04, min: -.85, ask: .1, gap: .3, high: .35 };

  var LEADIN = /^ (?:(?:hi|hey|hello|yo|so|ok|okay|um|uh|well|and|but|also|sorry|please|actually|thanks|one more question|quick question|another question|just curious|just wondering|i have a question|i was (?:just )?wondering(?: if)?|im wondering(?: if)?|i want to know(?: if)?|id like to know(?: if)?|do you know(?: if)?|can you tell me(?: if)?|could you tell me(?: if)?|before i sign up|before we sign up|before i download it|my friend told me about this|i saw your ad|i just found this)(?= ) ?)+/;
  var ready;
  function keys() {
    return ready || (ready = QA.map(function (qa) {
      var r = { qa: qa, sets: [], phrases: [] };
      qa.k.forEach(function (k) {
        var strong = k[0] === '!'; if (strong) k = k.slice(1);
        if (strong || /[|+]/.test(k)) r.sets.push({ strong: strong, need: k.split('+').map(function (p) { return p.split('|').map(function (a) { return clean(a).trim(); }); }) });
        else { var c = clean(k); r.phrases.push([c, c.trim().split(' ').length]); }
      });
      return r;
    }));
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
  '#tt-ask .g{height:10px}#tt-ask .i{padding-left:9px;text-indent:-9px;margin-top:4px}#tt-ask .j{padding-left:18px;text-indent:-18px;margin-top:4px}' +
  '#tt-ask .u{max-width:85%;align-self:flex-end;background:#26262B;color:#fff;padding:9px 14px;border-radius:12px;overflow-wrap:anywhere;font-size:16px}' +
  '#tt-ask .l{display:flex;flex-wrap:wrap;gap:4px 18px}' +
  '#tt-ask .l a{color:#22D3C5;font-size:16px;font-weight:600;text-decoration:underline;text-underline-offset:3px;padding:8px 0}' +
  '#tt-ask .l a.go{background:#22D3C5;color:#06201E;text-decoration:none;padding:12px 18px;border-radius:10px}#tt-ask .l a.go:hover{background:#4BE0D4}' +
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
  var note = el('p', 'n', AI ? 'Typed questions are answered by AI, which can be wrong. Please don’t share names or personal details.' : 'Automated answers. Please don’t share names or personal details.');
  panel.appendChild(note);
  root.appendChild(open); root.appendChild(panel); document.body.appendChild(root);

  /* On phones this would pop the keyboard up over the answer. */
  function focusInput() { if (!window.matchMedia('(pointer: coarse)').matches) input.focus({ preventScroll: true }); }
  function chips(ids, more) {
    var old = log.querySelector('.c'); if (old) old.remove();
    var c = el('div', 'c');
    if (more) {
      var d = el('button', '', 'Tell me more'); d.type = 'button';
      d.addEventListener('click', function () {
        if (busy) return;
        var mine = el('div', 'u', 'Tell me more'); log.appendChild(mine); say(more.m); chips(more.n);
        lastHit = { n: more.n }; log.scrollTop = mine.offsetTop - log.offsetTop - 14; focusInput();
      });
      c.appendChild(d);
    }
    ids.forEach(function (id) {
      var b = el('button', '', byId[id].q); b.type = 'button';
      b.addEventListener('click', function () { ask(byId[id].q, byId[id]); focusInput(); });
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
  var state = null, busy = false, lastHit = null;
  var MORE = /^(ok |yes |yeah |please |and )*(tell me more|more|more info|more information|more details|more detail|go on|continue|elaborate|explain more|can you tell me more|what else|anything else|say more|i want to know more)( please| about (it|that|this))?$/;
  /* Bullets and steps hang, so a wrapped line sits under its own text. */
  function say(text) {
    var b = el('div', 'b');
    text.split('\n').forEach(function (line) { b.appendChild(el('div', !line ? 'g' : /^• /.test(line) ? 'i' : /^\d+\. /.test(line) ? 'j' : '', line)); });
    log.appendChild(b);
  }
  var SAFE_LINE = '\n\nIf someone is hurting you or a child, or you feel unsafe, tell an adult you trust right away. In an emergency, call 911.';
  function answer(text, hit) {
    var fresh = !hit;
    if (!hit && lastHit && MORE.test(clean(text).trim())) {
      if (lastHit.m) say(lastHit.m); else say('That’s what I have on that. The contact page can tell you more, or try one of these.');
      if (!lastHit.m) links([CONTACT]);
      chips(lastHit.n || START); lastHit = { n: lastHit.n }; return;
    }
    if (!hit) {
      /* "How much is it and does it work for hockey?" gets both answers. */
      var parts = text.split(/\?+\s+|\s(?:and|also|plus)\s+(?=(?:how|what|is|are|can|could|does|do|where|who|will|when)\b)/i).filter(function (p) { return p && p.trim(); }).slice(0, 3);
      var hits = [];
      if (parts.length > 1) parts.forEach(function (p) { var h = find(p); if (h && h.q && hits.indexOf(h) < 0) hits.push(h); });
      hit = find(text);
      if (hits.length > 1 && !(hit && hit.stop)) {
        hits.slice(0, 2).forEach(function (h) { var first = lead(h, text); say(h.id === 'compare' && first ? first : first + h.a); if (h.l) links(h.l.slice(0, 1)); });
        lastHit = hits[1]; chips(hits[1].n); return;
      }
    }
    if (hit) {
      var first = lead(hit, text);
      say(hit.id === 'compare' && first ? first : first + hit.a);
      if (hit.l) links(hit.l);
      chips(fresh && unsure === 1 ? near3.filter(function (id) { return id !== hit.id; }).slice(0, 2).concat((hit.n || []).slice(0, 1)) : hit.n || (hit.c ? START : []), hit.m && hit);
      if (hit.q && !hit.stop) lastHit = hit;
    } else if (unsure === 2 && near3.length > 1) {
      say('I want to get this right. Is it one of these? If not, try asking it another way, or send Team Thrive a note.' + (careful ? SAFE_LINE : ''));
      links([CONTACT]);
      chips(near3);
    } else {
      say('I don’t have an answer to that one, and I don’t want to guess. Send a note on the contact page and Team Thrive will reply by email, or try one of these.' + (careful ? SAFE_LINE : ''));
      links([CONTACT]);
      chips(START);
    }
  }
  /* Booking: three taps, then the contact form opens with the request
     written out. Names and email go in that form, never in the chat. */
  var BOOK_RE = /\b(book|schedule|set up|arrange|request|sign up for|get|want|need|like|have|do|can i|can we)\b.*\b(demo|call|zoom|meeting|appointment|consultation)\b|^(please |can you |could you |will you |can someone |could someone |someone )*call (me|us)( back| please| today| tomorrow| later)*$|\b(give me a call|get on a call|hop on a call|jump on a call|talk to sales|speak to sales|contact sales|sales team|sales rep)\b|^(a )?(demo|call|meeting|appointment|book|booking|consultation)( please)?$/;
  var NOT_BOOK = /\b(watch|video|demo (period|account|version)|names|see (a|the|your) demo|call (some|any)(one|body)|call (them|him|her)|practice|practices|game|games|event|events|coach|coaches|parent|parents|team|teams|child|kid|son|daughter|911|police|tournament|cancel|reschedule|athlete|athletes|player|players)\b/;
  function wantsBook(t) { t = clean(t).trim(); return BOOK_RE.test(t) && !NOT_BOOK.test(t); }
  var STEPS = [
    ['kind', 'Happy to help you book. Which would you like?', [['A quick call', 'call'], ['A demo of the app', 'demo']]],
    ['who', 'Who are you with?', [['A club or gym', 'club'], ['I coach a team', 'coach'], ['I’m a parent', 'parent'], ['I’m an athlete', 'athlete'], ['Something else', 'other']]],
    ['when', 'When is best for you?', [['Weekday mornings', 'mornings'], ['Weekday afternoons', 'afternoons'], ['Weekday evenings', 'evenings'], ['Weekends', 'weekends'], ['Any time', 'any']]]
  ];
  function book(i, got) {
    var step = STEPS[i], old = log.querySelector('.c'); if (old) old.remove();
    if (got.who === 'athlete') {
      say('Great that you’re interested! Please ask a parent, guardian or coach to book it with you. They can use this same button.');
      chips(['athletes', 'what', 'app']); lastHit = null; return;
    }
    if (!step) {
      say('Almost done. The next page has your request filled in. Add your name and email, press send, and Team Thrive will email you to set a time.');
      var d = el('div', 'l'), a = el('a', 'go', got.kind === 'call' ? 'Finish booking my call' : 'Finish booking my demo');
      a.href = 'contact.html?book=' + got.kind + '&who=' + got.who + '&when=' + got.when;
      d.appendChild(a); log.appendChild(d); chips(['what', 'cost']); lastHit = null; return;
    }
    say(step[1]);
    var c = el('div', 'c');
    step[2].forEach(function (o) {
      var b = el('button', '', o[0]); b.type = 'button';
      b.addEventListener('click', function () {
        if (busy) return;
        var mine = el('div', 'u', o[0]), next = {}; for (var k in got) next[k] = got[k];
        next[step[0]] = o[1]; log.appendChild(mine); book(i + 1, next);
        log.scrollTop = mine.offsetTop - log.offsetTop - 14; focusInput();
      });
      c.appendChild(b);
    });
    log.appendChild(c);
  }
  function ask(text, hit) {
    if (busy) return false;
    var mine = el('div', 'u', text); log.appendChild(mine);
    function top() { log.scrollTop = mine.offsetTop - log.offsetTop - 14; }
    if (hit ? hit.id === 'book' : !danger(clean(text)) && wantsBook(text)) { book(0, {}); top(); return true; }
    /* Hellos and thanks don't need the AI. */
    var quick = AI && !hit && chat(text);
    if (quick && /^(hello|thanks|bye)$/.test(quick.id)) hit = quick;
    if (!hit && danger(clean(text))) hit = DANGER;
    if (hit || !AI) { answer(text, hit); top(); return true; }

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
      say(r.answer);
      var l = (r.links || []).filter(function (x) { return Object.prototype.hasOwnProperty.call(LINKS, x); }).map(function (x) { return LINKS[x]; });
      if (l.length) links(l);
      if (r.outcome !== 'answered') chips(START);
    }).catch(function () {
      wait.remove();
      answer(text, null);
    }).then(function () {
      clearTimeout(timer); busy = false; send.disabled = false; top();
    });
    return true;
  }
  var back = open;
  function show(mode) {
    if (!window.ttAskModel && !show.asked) { show.asked = 1; var m = document.createElement('script'); m.src = SRC.replace(/ask\.js.*$/, 'ask-model.js'); document.head.appendChild(m); }
    panel.hidden = false; open.hidden = true; open.setAttribute('aria-expanded', 'true');
    if (mode === 'book') { ask(byId.book.q, byId.book); }
    else if (!log.childNodes.length) {
      log.appendChild(el('div', 'b', 'Hi! I can answer questions about Team Thrive or help you book a call or demo.'));
      chips(START);
    }
    /* On phones, leave the keyboard closed so the questions stay visible. */
    if (window.matchMedia('(pointer: coarse)').matches) close.focus(); else input.focus();
  }
  function hide() { panel.hidden = true; open.hidden = false; open.setAttribute('aria-expanded', 'false'); back.focus({ preventScroll: true }); }

  open.addEventListener('click', function () { back = open; show(); });
  /* Any link marked data-ask opens the chat; without this script it is
     still an ordinary link to the contact page. */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-ask]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); back = a; show(a.getAttribute('data-ask'));
  });
  close.addEventListener('click', hide);
  root.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { e.stopPropagation(); hide(); } });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = input.value.trim(); if (!v) return;
    if (ask(v)) input.value = '';
  });
  if (code) show();
  root.ttFind = function (t) { var r = find(t); return r ? r.id : null; };
})();
