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
     m: extra detail shown when someone asks for more. */
  var QA = [
    { id: 'what', q: 'What is Team Thrive?',
      k: ['what is team thrive', 'what is teamthrive', 'what is thrive', 'what is this', 'what is this app', 'what does it do', 'what does the app do', 'what do you do', 'what does team thrive do', 'what does thrive do', 'tell me about', 'who is it for', 'explain', 'overview', 'what is it', 'what exactly is', 'what this is', 'features', 'feature list', 'what can it do', 'how does it help', 'what do i get', 'why should', 'why use', 'benefits', 'information about', 'learn more about'],
      a: 'Team Thrive is one app for youth sports clubs, coaches, parents and athletes. It replaces the separate apps, group chats and spreadsheets a team usually needs.\n\n• Rosters for every team\n• One calendar for practices, games and tournaments\n• Team messages that show who has read them\n• Dues, payments and waivers\n• Attendance\n• Coach AI, which reviews game and practice video\n\nIt’s free for clubs and coaches, and works for any sport.',
      m: 'Everyone uses the same app and sees what applies to them.\n\n• Clubs see every team, who has paid, and reports on attendance and payments.\n• Coaches run rosters, events, messages and attendance.\n• Parents see all their children’s events, messages and payments.\n• Athletes 13 and older can have their own profile with a parent’s consent.',
      l: [HOW, DEMO], n: ['cost', 'clubs', 'coaches', 'parents'] },
    { id: 'cost', q: 'How much does it cost?',
      k: ['how much', 'cost', 'costs', 'price', 'prices', 'pricing', 'free', 'is it free', 'expensive', 'cheap', 'afford', 'pay for the app', 'have to pay', 'money', 'charge', 'charges', 'charged', 'subscription', 'monthly', 'hidden fees', 'free trial', 'trial'],
      a: '• Clubs, leagues, schools and organizations: free, with no subscription\n• Coaches: free, including Coach AI\n• Parents: free for schedules, messages and alerts\n\nFamilies can add a paid plan: $9.99 per month for one child, or $17.99 per month for two or three children, with a free trial.\n\nA 3% fee is added when a family pays for games, competitions and tournaments in the app.',
      m: 'The paid plans add Coach AI video analysis and the athlete journal. Nobody has to buy one to join a team, see the schedule or get messages. You can also pay by the year: $99.99 for one child, or $179.99 for two or three.\n\nPlans renew automatically until you cancel, and prices may not include tax. On the 3% fee: for a $100 tournament, the family pays $103 and the club gets $100.',
      l: [HOW], n: ['fee', 'plans', 'cancel'] },
    { id: 'fee', q: 'What is the 3% fee?',
      k: ['3%', 'three percent', 'percent', 'fee', 'fees', 'event fee', 'tournament cost', 'pay for a tournament', 'pay for tournaments', 'competition fees', 'tournament fee', 'transaction', 'commission', 'who pays', 'does the club pay', 'what do i pay', 'what do we pay', 'cut', 'take a cut', 'processing'],
      a: 'When a family pays for games, competitions and tournaments in the app, a 3% fee is added and the family pays it.\n\nFor a $100 tournament fee, the family pays $103 and the club gets the full $100. The club doesn’t pay a subscription.',
      n: ['cost', 'payout', 'dues'] },
    { id: 'plans', q: 'What’s in the paid plans?',
      k: ['paid plan', 'paid plans', 'plan', 'plans', 'pro', 'pro plan', 'elite', 'elite plan', 'yearly', 'annual', 'annually', 'pay annually', 'per year', 'premium', 'upgrade', 'two kids', 'three kids', '2 kids', '3 kids', 'two children', 'three children', '2 children', '3 children', '9.99', '17.99', 'family plan', 'journal', 'athlete journal', 'siblings', 'twins', 'triplets', 'subscriptions', 'two subscriptions', 'do i need a paid plan'],
      a: 'Both paid plans add two things for families: Coach AI video analysis and the athlete journal.\n\n• Pro covers one child: $9.99 per month or $99.99 per year\n• Elite covers two or three children: $17.99 per month or $179.99 per year\n\nThere’s a free trial, and the app shows how long it lasts before you subscribe. The plans are optional. Schedules, messages and alerts stay free, and coaches get Coach AI at no cost.',
      n: ['ai', 'cancel', 'cost'] },
    { id: 'cancel', q: 'Can I cancel anytime?',
      k: ['cancel', 'cancel my', 'cancel the', 'cancelling', 'canceling', 'cancellation', 'refund', 'refunds', 'refunded', 'money back', 'renew', 'renews', 'auto renew', 'stop my plan', 'stop paying', 'end my subscription', 'unsubscribe', 'locked in', 'contract', 'commitment'],
      a: 'Yes, there’s no long-term commitment. Cancel in the app, or in your App Store or Google Play subscription settings.\n\nYour plan keeps working until the end of the billing period you’ve paid for. That period isn’t refunded, except where the law or app store policy requires it. Plans renew automatically until you cancel.',
      l: [['Terms of Service', 'terms-of-service.html']], n: ['plans', 'cost'] },
    { id: 'clubs', q: 'How does it work for clubs?',
      k: ['club', 'clubs', 'league', 'leagues', 'school', 'schools', 'organization', 'organizations', 'director', 'directors', 'gym', 'academy', 'several teams', 'multiple teams', 'many teams', 'run a club', 'run a gym', 'manage teams', 'branding', 'logo', 'our club', 'my club', 'my gym', 'club owner', 'i run a', 'i own a', 'we run a', 'we are a', 'reports'],
      a: 'You run every team from one place:\n\n• See all your teams, coaches and members in one overview\n• Build rosters, or import ones you already have\n• See who has paid and who hasn’t, and send reminders\n• Manage waivers\n• See attendance and payment reports across teams\n• Add your club branding\n\nIt’s free for clubs, leagues, schools and other organizations.',
      m: 'To get started:\n\n1. Create your club and add your teams and coaches.\n2. Build or import your rosters.\n3. Share one invitation link so parents can join.\n4. Add the season’s events.\n5. Connect your club’s Stripe account so payments go to you.\n\nTeam Thrive can also set up your teams and rosters for you. Ask through the contact page.',
      l: [['For organizations', 'for-organizations.html'], DEMO], n: ['start', 'payout', 'dues', 'fee'] },
    { id: 'start', q: 'How do we get our club started?',
      k: ['get our club started', 'get my club started', 'set up my club', 'set up our club', 'set up a club', 'set up my team', 'set up a team', 'create a team', 'create a club', 'make a team', 'set up', 'set it up', 'set this up', 'setup', 'onboarding', 'onboard', 'how do we start', 'how do clubs start', 'add my team', 'import', 'import roster', 'import our roster', 'switch from', 'switching', 'move from', 'transfer', 'migrate', 'how long does it take', 'hard to set up', 'easy to use', 'training', 'help us set up', 'pilot'],
      a: '1. Get the app and create your club or team.\n2. Add your coaches and athletes, or import a roster you already have.\n3. Share one invitation link so parents can join.\n4. Add practices, games and tournaments.\n5. Connect your club’s Stripe account if you want to collect payments.\n\nWould you rather not do it yourself? Team Thrive can set up your teams and rosters for you. Just ask on the contact page.',
      l: [CONTACT, DEMO], n: ['clubs', 'payout', 'app'] },
    { id: 'payout', q: 'How does our club get paid?',
      k: ['stripe', 'get paid', 'gets paid', 'payout', 'payouts', 'bank', 'bank account', 'collect payments', 'collect money', 'collect fees', 'accept payments', 'take payments', 'credit card', 'credit cards', 'debit card', 'apple pay', 'venmo', 'where does the money go', 'pay in the app', 'pay online', 'safe to pay'],
      a: 'Payments run through Stripe. Your club connects its own Stripe account once, then families pay in the app and the money goes straight to the club.\n\nWhen a family pays for games, competitions and tournaments, a 3% fee is added and the family pays it. For a $100 tournament fee, the club gets the full $100.',
      l: [CONTACT], n: ['dues', 'fee', 'clubs'] },
    { id: 'dues', q: 'Can it track dues and waivers?',
      k: ['dues', 'waiver', 'waivers', 'payment', 'payments', 'who has paid', 'who paid', 'who owes', 'owe', 'owes', 'track payments', 'invoice', 'invoices', 'unpaid', 'late payments', 'payment reminders', 'sign a waiver', 'forms', 'paperwork'],
      a: 'Yes, both.\n\n• Clubs see who has paid and who hasn’t, across every team\n• Reminders go out automatically\n• Waivers are managed in the app too\n• Parents see what’s due, what’s been paid, and for which team',
      n: ['payout', 'fee', 'clubs'] },
    { id: 'coaches', q: 'How does it work for coaches?',
      k: ['coach', 'coaches', 'coaching', 'roster', 'rosters', 'i coach', 'my team', 'for coaches', 'team manager', 'volunteer coach'],
      a: 'You can run your whole team from your phone:\n\n• Build a roster, or import athletes from another team\n• Schedule practices, games and tournaments, and everyone gets notified\n• Message the whole team or one person, and see who has read it\n• Share videos and playbooks\n• Track attendance\n• Use Coach AI to review video\n\nIt’s all free for coaches.',
      m: 'A few more details:\n\n• Each athlete’s profile keeps their attendance history, payment status and your notes.\n• Journey shows an athlete’s history with every team, with season statistics.\n• The calendar can be filtered by team, type or date.\n• Assistant coaches can have their own access.',
      l: [['For coaches', 'for-coaches.html'], HOW], n: ['ai', 'messages', 'schedule', 'attendance'] },
    { id: 'assistant', q: 'Can assistant coaches have access?',
      k: ['assistant coach', 'assistant coaches', 'co coach', 'other coaches', 'add a coach', 'add coaches', 'add staff', 'staff', 'more than one coach', 'multiple coaches', 'permissions', 'admin access'],
      a: 'Yes. You can add staff to a team, and assistant coaches get their own access. Clubs can see all their coaches in one overview.',
      n: ['coaches', 'clubs'] },
    { id: 'messages', q: 'How does team messaging work?',
      k: ['message', 'messages', 'messaging', 'chat', 'chats', 'group chat', 'text', 'texts', 'texting', 'read receipts', 'who has read', 'who read', 'announcement', 'announcements', 'communicate', 'communication', 'dm', 'message the team', 'message parents', 'contact the coach', 'talk to the coach', 'message my coach', 'whatsapp', 'email the team'],
      a: 'Coaches can message the whole team or one person, and share videos, playbooks and announcements. Read receipts show who has seen each message.\n\nParents get announcements straight from coaches and have parent group chats. Athletes with their own profile can use team chat.',
      n: ['safety', 'schedule', 'coaches'] },
    { id: 'schedule', q: 'How do schedules and alerts work?',
      k: ['calendar', 'schedule', 'schedules', 'scheduling', 'event', 'events', 'alert', 'alerts', 'notification', 'notifications', 'notify', 'notified', 'reminder', 'reminders', 'rsvp', 'practice', 'practices', 'practice times', 'game time', 'games', 'meets', 'change the time', 'plans change', 'rain', 'cancelled practice', 'practice is cancelled', 'canceled practice', 'practice gets cancelled', 'game is cancelled', 'rescheduled'],
      a: 'Coaches add practices, games and tournaments with the time, place and notes. Athletes and parents are notified, and get an alert when plans change.\n\nParents see every child’s events in one calendar, open an event for the details, and confirm attendance.',
      n: ['attendance', 'messages', 'parents'] },
    { id: 'attendance', q: 'Can I track attendance?',
      k: ['attendance', 'who is coming', 'who is going', 'who showed up', 'absent', 'absence', 'absences', 'missed practice', 'take attendance', 'track attendance', 'confirm attendance'],
      a: 'Yes. Families confirm whether they’ll be there, and coaches track attendance for each event. Every athlete’s profile keeps their attendance history, and clubs can see attendance reports across teams.',
      n: ['schedule', 'coaches', 'clubs'] },
    { id: 'parents', q: 'How does it work for parents?',
      k: ['parent', 'parents', 'mom', 'dad', 'mother', 'father', 'guardian', 'grandparent', 'my kid', 'my kids', 'my child', 'my children', 'my son', 'my daughter', 'family', 'families', 'for parents', 'more than one child', 'multiple kids', 'different teams'],
      a: 'Join with the invitation link from your team, then link your children to your account. After that you can:\n\n• See all your children’s events in one calendar, even on different teams\n• Confirm attendance\n• Get coach announcements, and alerts when plans change\n• Use parent group chats\n• See what’s due and what’s been paid\n\nAll of that is free.',
      m: 'If you want video analysis and an athlete journal for your child, paid plans are $9.99 per month for one child or $17.99 per month for two or three.\n\nFor a child under 13, you run their profile. At 13 and older they can have their own, once you consent.',
      l: [['For parents', 'for-parents.html'], HOW], n: ['join', 'under13', 'plans', 'safety'] },
    { id: 'athletes', q: 'Can athletes have their own profile?',
      k: ['athlete', 'athletes', 'player', 'players', 'teen', 'teens', 'teenager', 'teenagers', 'own profile', 'own account', 'highlights', 'stats', 'statistics', 'profile', 'high school', 'for athletes'],
      a: 'Yes, at 13 and older, with a parent’s consent. Athletes can:\n\n• Add their position, stats and highlights\n• See practices, games and tournaments, with reminders\n• Confirm whether they’ll be there\n• Use team chat with teammates and coaches\n\nA paid plan adds Coach AI video review and an athlete journal. Children under 13 can’t have their own account.',
      l: [['For athletes', 'for-athletes.html'], ['Parental consent', 'parental-consent.html']], n: ['under13', 'ai', 'recruit'] },
    { id: 'under13', q: 'What about kids under 13?',
      k: ['under 13', 'under thirteen', 'younger than 13', 'below 13', 'little kids', 'young kids', 'young children', 'minimum age', 'how old', 'what age', 'age', 'ages', 'age limit', 'consent', 'parental consent', 'parent permission', '5 year old', '6 year old', '7 year old', '8 year old', '9 year old', '10 year old', '11 year old', '12 year old'],
      a: 'Children under 13 can’t have their own account, but they can still be on a team in Team Thrive. A parent runs their profile, or a club or coach does with the parent’s documented consent.\n\nAt 13 and older, athletes can have their own profile once a parent consents.',
      l: [['Parental consent', 'parental-consent.html']], n: ['parents', 'safety', 'athletes'] },
    { id: 'ai', q: 'What is Coach AI?',
      k: ['coach ai', 'ai', 'artificial intelligence', 'video', 'videos', 'video analysis', 'video review', 'analyze', 'analysis', 'analyse', 'film', 'game film', 'review my video', 'review video', 'upload video', 'upload a video', 'footage', 'film room', 'feedback on my'],
      a: 'Coach AI reviews game or practice video. Upload a clip, and it breaks down the video and suggests what to work on. Phone footage is fine.\n\n• Coaches: free\n• Families: included in both paid plans, from $9.99 per month. Parents get an AI tab where they can upload their athlete’s video and ask questions in a chat',
      m: 'It works for games and practices, in any sport. It’s a tool to help with training, so it doesn’t replace a coach, and it can’t give medical advice about an injury.',
      n: ['plans', 'coaches', 'athletes'] },
    { id: 'journey', q: 'What is Journey?',
      k: ['journey', 'athlete journey', 'history', 'team history', 'past teams', 'past seasons', 'last season', 'season stats', 'season statistics', 'kids stats', 'childs stats', 'stats from last season', 'track progress', 'progress over time'],
      a: 'Journey is an athlete’s history with every team they’ve been on, with statistics for each season. It’s in the app now, so their record stays in one place as they change teams.\n\nCoaches can also keep notes on their athletes.',
      n: ['athletes', 'ai', 'coaches'] },
    { id: 'join', q: 'How do I join my team?',
      k: ['join', 'joining', 'sign up', 'signup', 'sign my', 'register', 'get started', 'start', 'invite', 'invitation', 'link', 'qr', 'qr code', 'scan', 'code', 'how do i join', 'join my team', 'join a team', 'create an account', 'make an account', 'log in', 'login', 'lost my link', 'did not get an invite'],
      a: '1. Get the app on your iPhone or Android phone.\n2. Open the invitation link from your team, or scan their code.\n3. Link your children to your account.\n\nNo link? Ask your coach or club to send it again. If your team isn’t on Team Thrive yet, a coach or club can start for free.',
      l: APPS, n: ['parents', 'start', 'app'] },
    { id: 'app', q: 'Where do I get the app?',
      k: ['download', 'install', 'app store', 'google play', 'play store', 'iphone', 'android', 'ios', 'ipad', 'samsung', 'phone', 'phones', 'where do i get', 'where can i get', 'get the app', 'which phones'],
      a: 'Team Thrive is on the App Store and Google Play, and it’s free to download. iPhone needs iOS 16.4 or later.\n\nOnce you have it, use your team’s invitation link to join, or create your own team or club.',
      l: APPS, n: ['join', 'start', 'web'] },
    { id: 'web', q: 'Is there a web version?',
      k: ['web version', 'website version', 'on a computer', 'on my computer', 'laptop', 'desktop', 'chromebook', 'windows', 'mac', 'on the web', 'browser'],
      a: 'Not yet. A web version is in development, so a coach will be able to set up a whole season on a computer. For now, Team Thrive is an app for iPhone and Android.',
      l: APPS, n: ['soon', 'app'] },
    { id: 'soon', q: 'What’s coming next?',
      k: ['coming soon', 'coming next', 'roadmap', 'new features', 'future', 'in development', 'planned', 'next version', 'upcoming', 'when will'],
      a: 'These are in development, not available yet:\n\n• A web version for setting up a season on a computer\n• Taking a photo of a printed schedule to add it to the calendar\n• Soccer-specific tools, on top of what soccer clubs already use today\n\nI don’t have release dates. Clubs can ask about a pilot on the contact page.',
      l: [CONTACT], n: ['web', 'what'] },
    { id: 'sports', q: 'Which sports is it for?',
      k: ['sport', 'sports', 'what sports', 'which sports', 'any sport', 'soccer', 'football', 'hockey', 'gymnastics', 'volleyball', 'basketball', 'baseball', 'softball', 'lacrosse', 'swim', 'swimming', 'tennis', 'golf', 'rugby', 'track and field', 'cheer', 'cheerleading', 'dance', 'wrestling', 'martial arts', 'karate'],
      a: 'Any youth sport. Rosters, schedules, payments, team chat and video all work the same way whatever your team plays, and it works for solo sports like gymnastics as well as team sports.\n\nIf your children play different sports, you can see all their events in one calendar.',
      n: ['clubs', 'coaches', 'ai'] },
    { id: 'recruit', q: 'Does it help with college recruiting?',
      k: ['college', 'colleges', 'recruit', 'recruiting', 'recruited', 'recruiter', 'recruiters', 'recruitment', 'scout', 'scouts', 'scouted', 'scholarship', 'scholarships', 'get noticed', 'discovered', 'd1', 'ncaa', 'nil'],
      a: 'Athletes 13 and older can build a profile with their position, stats and highlights to help coaches see what they can do.\n\nFor anyone under 18, recruiting visibility is off unless a parent turns it on, and a parent can turn it off again anytime. Team Thrive isn’t a recruiter and can’t promise a roster spot or scholarship.',
      l: [['For athletes', 'for-athletes.html']], n: ['athletes', 'ai', 'safety'] },
    { id: 'safety', q: 'How are kids kept safe?',
      k: ['safe', 'safety', 'is it safe', 'safe for kids', 'keep kids safe', 'who can see', 'who sees', 'see my child', 'see my kid', 'see my kids', 'strangers', 'predator', 'predators', 'safesport', 'public profile', 'is my child visible', 'photos', 'photos of my', 'pictures', 'pictures of my', 'can coaches message', 'can adults message', 'message my child', 'message my kid', 'message kids', 'text my kid', 'background check', 'background checks'],
      a: '• Children under 13 can’t have their own account\n• Athletes 13 and older need a parent’s consent\n• Recruiting visibility is off for anyone under 18 unless a parent turns it on\n• Adults may only contact young athletes for team-related reasons\n• Personal information is never sold\n\nTeam Thrive doesn’t run background checks on coaches. Clubs are responsible for that. To report a concern, use the contact page, and call 911 if someone is in danger.',
      l: [['Acceptable use', 'acceptable-use.html'], CONTACT], n: ['privacy', 'under13'] },
    { id: 'privacy', q: 'What do you do with our information?',
      k: ['kids data', 'childs data', 'childrens data', 'data safe', 'privacy', 'data', 'secure', 'security', 'hacked', 'encrypted', 'personal information', 'my information', 'our information', 'privacy policy', 'sell my data', 'sell data', 'coppa', 'gdpr', 'share my data', 'ads', 'advertising'],
      a: 'Personal information is used to run the app, and shared with your club and coaches so they can manage the team. It’s never sold, and children’s information isn’t used for targeted ads.\n\nA parent can ask to see, correct or delete their child’s information at any time. No app can promise perfect security, and the Privacy Policy explains how information is protected.',
      l: [['Privacy policy', 'privacy-policy.html'], ['Parental consent', 'parental-consent.html']], n: ['delete', 'safety'] },
    { id: 'delete', q: 'How do I delete an account?',
      k: ['delete', 'delete my account', 'delete account', 'delete my data', 'delete the account', 'remove my account', 'remove my child', 'remove my kid', 'close my account', 'erase', 'delete my childs', 'delete my information', 'leave a team', 'leave the team'],
      a: 'You can ask for your account, or your child’s information, to be deleted at any time. Use the controls in the app, or send a request through the contact page. You may be asked to confirm who you are first.\n\nIf you have a paid plan, cancel it in your app store settings too, so it doesn’t renew.',
      l: [CONTACT, ['Privacy policy', 'privacy-policy.html']], n: ['cancel', 'privacy'] },
    { id: 'demo', q: 'Can I see a demo?',
      k: ['demo', 'see a demo', 'watch', 'demo video', 'walkthrough', 'walk through', 'show me', 'see it in action', 'screenshots', 'what does it look like', 'book a call', 'schedule a call', 'presentation', 'try it'],
      a: 'Yes. There’s a three-minute video showing how a club sets up teams, invites families, runs a season and gets paid.\n\nWant to see it with your own teams? Send a note on the contact page and Team Thrive can set it up for you. You can also download the app free and try it.',
      l: [DEMO, CONTACT], n: ['start', 'clubs', 'cost'] },
    { id: 'compare', q: 'How is it different from other apps?',
      k: ['teamsnap', 'gamechanger', 'game changer', 'sportsengine', 'sports engine', 'heja', 'spond', 'teamapp', 'leagueapps', 'playmetrics', 'byga', 'hudl', 'groupme', 'band app', 'different from', 'difference between', 'compare', 'compared', 'comparison', 'better than', 'vs', 'versus', 'other apps', 'alternative', 'competitors'],
      a: 'I can’t compare it with other apps feature by feature, but here’s what Team Thrive puts in one place:\n\n• Rosters, scheduling and attendance\n• Messages with read receipts\n• Dues, payments and waivers\n• AI video review\n\nIt’s free for clubs and coaches with no subscription. The easiest way to compare is to watch the demo or try it with one team.',
      l: [DEMO, CONTACT], n: ['cost', 'start', 'ai'] },
    { id: 'who', q: 'Who is behind Team Thrive?',
      k: ['who made', 'who founded', 'who started', 'founder', 'founders', 'ceo', 'who owns', 'who runs', 'who created', 'who built', 'who is behind', 'your team', 'the owner', 'the company', 'about the company', 'about you', 'about us'],
      a: 'Aliza Avital-Caplan founded Team Thrive and is the CEO. She is the mother of a competitive gymnast and saw the need for change in youth sports.\n\nCourtney Guertin is the technical co-founder. Craig Zappa, owner and head coach of ENA Gymnastics with 38 years of coaching experience, is an advisor.',
      l: [['About us', 'about.html']], n: ['what', 'talk'] },
    { id: 'medical', q: 'I have an injury question',
      k: ['injury', 'injured', 'concussion', 'hurts', 'my knee', 'my ankle', 'my shoulder', 'my back', 'sprain', 'doctor', 'medical', 'pain', 'diet', 'lose weight', 'cut weight'],
      a: 'I can’t give medical advice. Please ask a doctor or your athletic trainer before training again. In an emergency, call 911.',
      n: ['what'] },
    { id: 'talk', q: 'Can I talk to someone?',
      k: ['talk to someone', 'talk to a person', 'human', 'real person', 'contact', 'contact us', 'email you', 'customer support', 'get support', 'need support', 'call', 'call me', 'phone number', 'speak to', 'speak with', 'problem', 'not working', 'doesnt work', 'wont open', 'wont load', 'crashes', 'crashing', 'bug', 'broken', 'error', 'forgot my password', 'password', 'locked out', 'customer service', 'partner', 'partnership', 'press', 'invest'],
      a: 'Yes. Fill out the short form on the contact page and Team Thrive will reply by email.\n\nIf something isn’t working, say what phone you have and what you were trying to do. That helps them sort it out faster. Please don’t include a password.',
      l: [CONTACT], n: ['app', 'join'] }
  ];
  var START = ['what', 'cost', 'clubs', 'coaches', 'parents', 'app'];
  var byId = {};
  QA.forEach(function (x) { byId[x.id] = x; });

  /* Checked before anything else, so a child asking for help never gets a sales answer. */
  var DANGER = { id: 'danger', stop: 1,
    a: 'I’m really sorry. You deserve to be safe, and this isn’t your fault.\n\n• If you’re in danger right now, call 911.\n• Tell an adult you trust, like a parent, teacher or school counselor.\n• You can call or text 988 anytime to talk to someone, for free.\n\nI’m an automated assistant, so nobody at Team Thrive will see this message. To report someone or something in the app, use the contact page.', l: [CONTACT] };
  var DANGER_RE = /\b(suicid\w*|kill (myself|me)|killing myself|end my life|want to die|wanna die|dont want to (live|be alive)|hurt(ing)? myself|self harm|cut(ting)? myself|abus(e|ed|es|ing|ive)|molest\w*|rap(e|ed|ist)|assault\w*|groom(ed|ing)|nudes?|naked|touch(es|ed|ing)? (me|my|him|her|kids|children|them)|(hit|hits|hitting|beat|beats|beating|slap|slaps|slapped|punch|punches|punched|kick|kicks|kicked|chok(e|es|ed)|hurt|hurts|hurting|threaten|threatens|threatened|scares|scaring) (me|him|her|my (son|daughter|kid|child))(?! (\w+ )?(ankle|knee|arm|leg|foot|back|shoulder|wrist|hand|head|finger|elbow|hip|toe|neck|first|personal|best))|(scared|afraid) of (my|the|him|her)|im scared|i am scared|feel unsafe|feels unsafe|(dont|do not|doesnt|didnt|not|never) (feel|felt|feeling) safe|not safe at|(pictures?|pics?|photos?|videos?) of (my|her|his|your) body|ask(s|ed|ing)? (me|him|her|my (son|daughter|kid|child)) (for|to send) (\w+ )?(pictures?|pics?|photos?|selfies?)|send (him|her|them) (\w+ )?(pics?|selfies?)|(meet|see|be|alone) (up )?(with )?(me|him|her|my (son|daughter|kid|child)) alone|alone with (me|him|her|my (son|daughter|kid|child))|keep (it|this) (a )?secret|dont tell (my|your|his|her) (mom|dad|parents|mother|father)|run(ning)? away from home|follow(s|ed|ing) me|stalk\w*|creepy|bull(y|ies|ied|ying)|harass\w*|sexual\w*|inappropriate)\b/;
  /* Real questions we have no published answer to. Better to say so than to guess. */
  var UNKNOWN_RE = /\b(sync|syncs|google calendar|apple calendar|outlook|ical|integrat\w*|quickbooks|zapier|api|spanish|espanol|french|languages?|translat\w*|hipaa|offline|how many (users|clubs|teams|people|downloads|customers)|(any|have|your|read|good|see|the) reviews|testimonials|ratings?|hiring|jobs?|internship|careers?|salary|stock|valuation|revenue|investors?|weather|discount|coupon|promo|nonprofit discount|canada|uk|europe|australia|international|other countries|free throw|how do i (shoot|dribble|serve|hit|throw|kick|pitch)|livestream|live stream|streaming|scorekeep\w*|live scores?|gps|carpool\w*|merch\w*|uniforms?|insurance|tax|taxes|export|csv|print)\b/;

  /* Everyday chat. Only used when the message isn't also a real question. */
  var TALK = [
    { id: 'bot', r: /^(so |wait |hey |hi )*(are you|is this|am i talking to|r u) (a |an )?(real|human|person|bot|robot|ai|chatbot|machine|someone)/, a: 'I’m an automated assistant, not a person. I can answer questions about Team Thrive, and the contact page reaches someone on the team.', l: [CONTACT] },
    { id: 'name', r: /^((hi|hey|hello) )?(so )?(who are you|what are you|what is your name|do you have a name)$/, a: 'I’m the Team Thrive assistant. I can tell you what the app does, what it costs and how to get started.', c: 1 },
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

  /* Fix one-letter slips ("cancle", "scedule") using only words we know. */
  var vocab = {};
  QA.forEach(function (x) { x.k.concat(x.q).forEach(function (k) { clean(k).trim().split(' ').forEach(function (w) { vocab[w] = 1; }); }); });
  'about after again their there these those where which while would could should every other thing think with works using great really please people little night right first great today'.split(' ').forEach(function (w) { vocab[w] = 1; });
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

  /* Longer phrases beat single words; a miss returns null rather than a guess. */
  function find(text) {
    var raw = clean(text);
    if (DANGER_RE.test(raw)) return DANGER;
    var small = chat(text);
    if (small && !small.late) return small;
    var t = spell(raw), best = null, top = 0;
    if (MEDICAL_RE.test(t)) return byId.medical;
    if (UNKNOWN_RE.test(t)) return null;
    var age = t.match(/ (\d{1,2}) (?:year|yr|yo)/) || t.match(/ (?:is|am|im|turned|turns|age|aged) (\d{1,2}) (?!percent|teams|kids|athletes|players)/);
    if (age && +age[1] > 2 && +age[1] < 13) return byId.under13;
    if (age && +age[1] > 12 && +age[1] < 18) return byId.athletes;
    QA.forEach(function (x) {
      var s = 0;
      x.k.forEach(function (k) {
        var c = clean(k);
        if (t.indexOf(c) > -1) { var n = c.trim().split(' ').length; s += WHO[x.id] ? (n === 1 ? 2 : 2.5) : (n === 1 ? 3 : n * 2.5); }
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
  function say(text) { log.appendChild(el('div', 'b', text)); }
  function answer(text, hit) {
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
        hits.slice(0, 2).forEach(function (h) { say(h.a); if (h.l) links(h.l.slice(0, 1)); });
        lastHit = hits[1]; chips(hits[1].n); return;
      }
    }
    if (hit) {
      say(hit.a);
      if (hit.l) links(hit.l);
      chips(hit.n || (hit.c ? START : []), hit.m && hit);
      if (hit.q) lastHit = hit;
    } else {
      say('I don’t have an answer to that one, and I don’t want to guess. Send a note on the contact page and Team Thrive will reply by email, or try one of these.');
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
    if (!hit && DANGER_RE.test(clean(text))) hit = DANGER;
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
      log.appendChild(el('div', 'b', r.answer));
      var l = (r.links || []).filter(function (x) { return Object.prototype.hasOwnProperty.call(LINKS, x); }).map(function (x) { return LINKS[x]; });
      if (l.length) links(l);
      if (r.outcome !== 'answered') chips(START);
    }).catch(function () {
      wait.remove();
      if (code) note.textContent = 'Preview: the AI isn’t switched on yet, so these are written answers.';
      answer(text, null);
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
