// Ready-made pages with a cover, an icon and working parts: progress trackers, boards, voting tables, checklists and tables.
((root, factory) => {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BrightdeskWorkspaceTemplates = api;
})(typeof window === 'undefined' ? globalThis : window, () => {
  'use strict';

  const head = content => ({ type: 'heading', content });
  const text = content => ({ type: 'paragraph', content });
  const bullet = content => ({ type: 'bullet', content });
  const number = content => ({ type: 'numbered', content });
  const note = content => ({ type: 'callout', content });
  const checks = (...items) => ({
    type: 'checklist',
    items: items.map(item => (Array.isArray(item) ? { text: item[0], checked: true } : { text: item, checked: false }))
  });
  const table = (...rows) => ({ type: 'table', rows });
  // Dates in a tracker are counted from today.
  const tracker = (...rows) => ({
    type: 'tracker',
    rows: rows.map(([task, who, from, state]) => ({
      text: task,
      who,
      from,
      state
    }))
  });
  const voting = (...rows) => ({
    type: 'voting',
    data: {
      rows: rows.map(([idea, pros, cons, ...votes]) => ({
        idea,
        pros,
        cons,
        votes
      }))
    }
  });
  const board = columns => ({ type: 'board', columns });

  const PAGES = [
    {
      id: 'project-hub',
      name: 'Project hub',
      group: 'Work',
      about: 'One page for a whole project: the goal, who does what, where it stands and what was decided.',
      inside: ['A progress tracker with names and dates', 'Goal, milestones and risks', 'A list of decisions'],
      words: 'plan brief status',
      icon: '🚀',
      cover: 'night',
      blocks: () => [
        note('Goal: a new website that answers the ten most common questions in under a minute.'),
        head('Where we are'),
        tracker(
          ['Talk to thirty customers', 'Ivy Chen', -4, 'done'],
          ['Two designs', 'Sam Reid', 3, 'in-progress'],
          ['Write the texts', 'Leo Hart', 12, 'not-started'],
          ['Order the pictures', 'Grace Webb', 1, 'blocked']
        ),
        head('Milestones'),
        table(
          ['Milestone', 'When', 'Ready when'],
          ['Design chosen', 'End of March', 'Everyone has seen it'],
          ['First version', 'Middle of May', 'Ten people have tried it'],
          ['Open', '1 June', 'The old site is off']
        ),
        head('What we decided'),
        bullet('We start with the phone, then the large screen.'),
        bullet('The shop stays open while we build.')
      ]
    },
    {
      id: 'meeting-page',
      name: 'Meeting notes',
      group: 'Work',
      about: 'Prepare a meeting, write during it and leave with clear tasks for everyone.',
      inside: ['Agenda, notes and decisions', 'Follow-up with names and dates', 'Ready to use every week'],
      words: 'minutes agenda',
      icon: '📝',
      cover: 'teal',
      blocks: () => [
        table(['When', 'Where', 'Who'], ['Tuesday, 10 am', 'Room 2', 'Grace, Sam, Ivy and Leo']),
        head('Agenda'),
        checks(['What has happened since last time'], 'The open day', 'New opening times'),
        head('Notes'),
        bullet('Last open day had 240 visitors. Most came before lunch.'),
        bullet('The car park was too small.'),
        note('Decided: the open day is on the second Saturday of March.'),
        head('Follow-up'),
        tracker(
          ['Book the hall', 'Grace Webb', 3, 'in-progress'],
          ['Ask about parking', 'Leo Hart', 7, 'not-started'],
          ['Write the invitation', 'Ivy Chen', 14, 'not-started']
        )
      ]
    },
    {
      id: 'brainstorm',
      name: 'Brainstorm and vote',
      group: 'Work',
      about: 'Collect ideas, weigh them up and let everyone vote for the best ones.',
      inside: ['A voting table with for and against', 'Simple rules for the group', 'What happens with the winner'],
      words: 'ideas workshop decision',
      icon: '💡',
      cover: 'blocks',
      blocks: () => [
        text('How can we get more people to our open day?'),
        head('The rules'),
        bullet('Every idea is welcome. We judge later.'),
        bullet('Build on the ideas of others.'),
        bullet('Everyone has three votes.'),
        head('Our ideas'),
        voting(
          ['Free coffee before ten', 'Cheap and easy', 'Long queues', 'Grace Webb', 'Ivy Chen', 'Sam Reid'],
          ['A treasure hunt for children', 'Families stay longer', 'Needs two helpers', 'Ivy Chen', 'Leo Hart'],
          ['Live music in the yard', 'Can be heard from the street', 'Costs $600', 'Sam Reid']
        ),
        head('What we do next'),
        checks('Choose the idea with the most votes', 'Find out what it costs', 'Decide who leads it')
      ]
    },
    {
      id: 'team-board',
      name: 'Team board',
      group: 'Work',
      about: 'See all the work of a team at a glance and move cards from To do to Done.',
      inside: ['A board with three columns', 'Names on the cards', 'A short plan for the week'],
      words: 'kanban tasks scrum',
      icon: '📌',
      cover: 'plum',
      blocks: () => [
        note('This week: the new price list goes out on Thursday.'),
        board({
          'To do': [
            ['New photos for the window', 'Sam Reid'],
            ['Order paper cups', 'Leo Hart']
          ],
          Doing: [
            ['New price list', 'Grace Webb'],
            ['Plan for the open day', 'Ivy Chen'],
            ['Text for the newsletter', 'Ivy Chen']
          ],

          Done: [['Training for the till', 'Leo Hart']]
        }),
        head('Good to know'),
        bullet('We look at the board every morning at nine, for ten minutes.'),
        bullet('Nobody works on more than two cards at once.')
      ]
    },
    {
      id: 'decision',
      name: 'Decision paper',
      group: 'Business',
      about: 'Write down a decision so that everyone understands it later: the choices, the reasons and the result.',
      inside: ['What it is about', 'Choices next to each other in a table', 'The decision and when to look again'],
      words: 'record options choice',
      icon: '⚖️',
      cover: 'slate',
      blocks: () => [
        head('What it is about'),
        text('Our lease ends in September. We need to decide whether we stay in the shop or move.'),
        head('The choices'),
        table(
          ['Choice', 'For', 'Against', 'Cost a year'],
          ['Stay', 'Customers know us here', 'Small kitchen', '$28,800'],
          ['Move to Station Street', 'Twice the space', 'Three weeks closed', '$34,200'],
          ['Two small shops', 'More customers', 'Needs four more people', '$51,000']
        ),
        note('Decision: we stay for two more years and build a larger kitchen.'),
        head('Why'),
        bullet('Eight out of ten customers live within walking distance.'),
        bullet('A new kitchen costs less than one year of higher rent.'),
        head('Look at it again'),
        text('In one year, or earlier if the rent goes up by more than 5%.')
      ]
    },
    {
      id: 'handbook',
      name: 'Team handbook',
      group: 'Business',
      about: 'Everything a new colleague needs on one page, with a table of contents that writes itself.',
      inside: ['A table of contents', 'Who to ask for what', 'A checklist for the first day'],
      words: 'onboarding manual procedure guide',
      icon: '📘',
      cover: 'sea',
      blocks: () => [
        { type: 'contents' },
        head('Welcome'),
        text('We are eight people who like good coffee and friendly mornings. This page answers most questions of your first weeks.'),
        head('Who to ask'),
        table(
          ['Question', 'Ask', 'Phone'],
          ['Pay and holidays', 'Grace Webb', '0491 570 006'],
          ['Machines and repairs', 'Leo Hart', '0491 570 156'],
          ['Computer and till', 'Ivy Chen', '0491 570 157']
        ),
        head('Your first day'),
        checks('Get your key and sign for it', 'See where the exits and the first aid box are', 'Make your first coffee', 'Have lunch with the team'),
        head('When you are ill'),
        number('Call Grace before eight.'),
        number('Tell her what has to be done today.'),
        number('Get well. Messages can wait.')
      ]
    },
    {
      id: 'trip',
      name: 'Trip plan',
      group: 'Personal',
      about: 'Plan a trip with family or friends: days, bookings, packing and what it costs.',
      inside: ['A table for every day', 'What is booked already', 'Packing list and costs that add up'],
      words: 'travel holiday itinerary',
      icon: '🧳',
      cover: 'dunes',
      blocks: () => [
        note('Four days in Tasmania. We leave on Friday at two.'),
        head('Day by day'),
        table(
          ['Day', 'Where', 'What we do'],
          ['Friday', 'Hobart', 'Arrive at 4 pm, walk by the harbour'],
          ['Saturday', 'Hobart', 'Market, then up the mountain'],
          ['Sunday', 'Port Arthur', 'Drive along the coast'],
          ['Monday', 'Home', 'Plane at 6 pm']
        ),
        head('Booked'),
        checks(['Plane'], ['Harbour House, two nights'], 'Car', 'Seaview Cabins, one night'),
        head('What it costs'),
        {
          ...table(['What', 'Cost'], ['Plane', '620'], ['Rooms', '540'], ['Car and fuel', '310'], ['Food', '400']),
          totals: ['', 'sum']
        },
        head('To take along'),
        checks('Rain jackets', 'Walking shoes', 'Camera and charger')
      ]
    },
    {
      id: 'goals-page',
      name: 'Goals and habits',
      group: 'Personal',
      about: 'Set a few goals, break them into steps and see every week how far you are.',
      inside: ['Goals with a date and a state', 'A table for your habits', 'Three questions for Sunday'],
      words: 'plan resolutions tracker',
      icon: '🌱',
      cover: 'forest',
      blocks: () => [
        text('Fewer goals, and more of them finished.'),
        head('My goals'),
        tracker(
          ['Run five kilometres without stopping', 'Me', 60, 'in-progress'],
          ['Read one book a month', 'Me', 30, 'in-progress'],
          ['Learn to play three songs', 'Me', 90, 'not-started']
        ),
        head('Habits this week'),
        table(
          ['Habit', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
          ['Walk', '✓', '✓', '', '✓', '', '', ''],
          ['Read', '✓', '', '✓', '✓', '', '', ''],
          ['Guitar', '', '✓', '', '', '', '', '']
        ),
        head('On Sunday'),
        number('What went well?'),
        number('What was in the way?'),
        number('What is the one thing for next week?')
      ]
    },
    {
      id: 'study-page',
      name: 'Study plan',
      group: 'Personal',
      about: 'Get ready for an exam: topics, dates, the hard parts and what you still have to practise.',
      inside: ['Topics with dates and progress', 'Summary of the hard parts', 'A list for the day itself'],
      words: 'school exam university learning',
      icon: '🎓',
      cover: 'hills',
      blocks: () => [
        note('Biology exam in two weeks. One topic every two days, and Sunday is free.'),
        head('Topics'),
        tracker(
          ['Cells', 'Me', -2, 'done'],
          ['How plants make food', 'Me', 1, 'in-progress'],
          ['Blood and breathing', 'Me', 3, 'not-started'],
          ['Old exams', 'Me', 8, 'not-started']
        ),
        head('The hard parts'),
        bullet('The order of the steps when a cell divides.'),
        bullet('Why plants need air at night too.'),
        head('The day itself'),
        checks('Two pens and a ruler', 'Water', 'Student card', 'Leave at eight')
      ]
    },
    {
      id: 'event-page',
      name: 'Event plan',
      group: 'Personal',
      about: 'Bring a party, a wedding or a club day together on one page that everyone can read.',
      inside: ['The program of the day', 'Who brings what', 'Tasks on a board'],
      words: 'party wedding celebration',
      icon: '🎉',
      cover: 'rust',
      blocks: () => [
        note('Summer party of the street, Saturday from three. About sixty people.'),
        head('The day'),
        table(
          ['Time', 'What', 'Who'],
          ['1 pm', 'Tables, chairs and lights', 'Leo and Ben'],
          ['3 pm', 'Coffee and cake', 'Everyone'],
          ['5 pm', 'Games for the children', 'Ella'],
          ['7 pm', 'Barbecue and music', 'Omar and Sam']
        ),
        head('What is left to do'),
        board({
          'To do': [
            ['Borrow three tables', 'Leo'],
            ['Make a playlist', 'Sam']
          ],
          Doing: [['Invitation for the letter boxes', 'Ella']],
          Done: [['Ask the council', 'Grace']]
        }),
        head('Who brings what'),
        checks(['Grace: two cakes'], 'Omar: salads', 'Mei: drinks', 'Ben: charcoal and the grill')
      ]
    },
    {
      id: 'team-goals',
      name: 'Team goals',
      group: 'Business',
      about: 'Three goals for the quarter, how you measure them and who looks after each one.',
      inside: ['Goals with a clear measure', 'A tracker with names and dates', 'A short check every Monday'],
      words: 'okr objectives results quarter planning',
      icon: '🎯',
      cover: 'plum',
      blocks: () => [
        note('This quarter: be the shop that people tell their friends about.'),
        head('Our three goals'),
        table(
          ['Goal', 'How we measure it', 'Now', 'Target'],
          ['Happier customers', 'Rating out of 5', '4.4', '4.7'],
          ['Faster answers', 'Answered within a day', '82%', '95%'],
          ['Less waste', 'Bags of rubbish a week', '14', '8']
        ),
        head('What we do for it'),
        tracker(
          ['Ask every customer one question', 'Grace Webb', 10, 'in-progress'],
          ['One shared inbox', 'Ivy Chen', 5, 'in-progress'],
          ['Sell bread from yesterday for half', 'Omar Said', -3, 'done'],
          ['New bins with clear signs', 'Leo Hart', 20, 'not-started']
        ),
        head('Every Monday'),
        number('Which number moved?'),
        number('What is in the way?'),
        number('Who needs help this week?')
      ]
    },
    {
      id: 'client-page',
      name: 'Client page',
      group: 'Business',
      about: 'Everything about one client: people, projects, what was agreed and what comes next.',
      inside: ['Contacts and agreements', 'Work in progress', 'Notes from every talk'],
      words: 'customer account crm contact',
      icon: '🤝',
      cover: 'teal',
      blocks: () => [
        note('Bright Dental, client since 2023. Likes short emails and clear prices.'),
        head('People'),
        table(['Name', 'Role', 'Phone'], ['Ben Okafor', 'Owner', '0491 570 156'], ['Mia Wong', 'Reception', '0491 570 157']),
        head('What we are doing'),
        tracker(
          ['New sign for the door', 'Sam Reid', 6, 'in-progress'],
          ['Appointment cards', 'Ivy Chen', -2, 'done'],
          ['Prices for next year', 'Grace Webb', 14, 'not-started']
        ),
        head('Agreed'),
        bullet('We answer within one working day.'),
        bullet('Bills go out on the first of the month and are paid within 14 days.'),
        head('Before the next talk'),
        checks(['Send photos of the cards'], 'Ask about the second room', 'Bring two samples for the sign')
      ]
    },
    {
      id: 'launch-page',
      name: 'Launch plan',
      group: 'Work',
      about: 'Bring something new out together: the message, the tasks, the day itself and what could go wrong.',
      inside: ['The message in one sentence', 'A board for all the work', 'The plan for the day, hour by hour'],
      words: 'product release marketing start',
      icon: '✨',
      cover: 'sea',
      blocks: () => [
        note('In one sentence: fresh coffee at your door, roasted yesterday.'),
        head('The work'),
        board({
          'To do': [
            ['Answers to common questions', 'Ivy Chen'],
            ['Thank you card in every box', 'Sam Reid']
          ],
          Doing: [
            ['Photos of the box', 'Sam Reid'],
            ['Test ten orders', 'Leo Hart']
          ],
          Ready: [['Price list', 'Grace Webb']]
        }),
        head('The day'),
        table(['Time', 'What', 'Who'], ['7 am', 'Website goes live', 'Ivy'], ['8 am', 'Email to 1,200 people', 'Grace'], ['Noon', 'First look at the orders', 'Everyone'], ['5 pm', 'Cake', 'Everyone']),
        head('If something goes wrong'),
        bullet('Payment does not work: take orders by phone, 0491 570 006.'),
        bullet('Too many orders: say so on the website, and deliver a day later.')
      ]
    },
    {
      id: 'home-hub',
      name: 'Family page',
      group: 'Personal',
      about: 'The things a household keeps asking about: numbers, plans, meals and who does what.',
      inside: ['Important numbers', 'Meals for the week', 'Jobs shared fairly'],
      words: 'household home kids chores meals',
      icon: '🏡',
      cover: 'hills',
      blocks: () => [
        note('Bins go out on Tuesday night. Yellow lid this week.'),
        head('Important numbers'),
        table(['Who', 'Number'], ['Doctor', '03 5550 0101'], ['School', '03 5550 0102'], ['Grandma', '0491 570 158']),
        head('Dinner this week'),
        table(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], ['Pasta', 'Soup', 'Curry', 'Fish', 'Pizza']),
        head('Who does what'),
        checks(['Ella: feed the cat'], 'Sam: empty the dishwasher', 'Mum: call the school', 'Everyone: shoes in the cupboard'),
        head('Coming up'),
        bullet('Saturday: swimming at ten.'),
        bullet('Next Friday: Grandma stays for the weekend.')
      ]
    },
    // Its words come from the studio handbook in WordCraft (MIT, see THIRD_PARTY_NOTICES.md).
    {
      id: 'studio-page',
      name: 'Studio page',
      group: 'Business',
      about: 'One page for a shared place: what everyone agrees on, what you own together and how to open the door.',
      inside: ['What we agree on', 'Shared equipment and who looks after it', 'How to open the studio'],
      words: 'community club makers handbook artcraft wordcraft',
      icon: '🎨',
      cover: 'rust',
      blocks: () => [
        note('A studio is a place where unfinished things are welcome.'),
        head('What we agree on'),
        bullet('Clean as you go. Leave a table the way you would like to find it.'),
        bullet('Label what is yours. Unlabelled supplies on the commons shelf are fair game.'),
        bullet('Ask before you borrow. A quick note helps everyone keep track.'),
        bullet('Quiet hours run from 9 to 11 on weekday mornings.'),
        head('Shared equipment'),
        table(['Equipment', 'Place', 'Steward', 'Booking'], ['Etching press', 'Back room', 'Mara O.', 'Sign-up sheet'], ['Kiln (cone 10)', 'Yard shed', 'Theo P.', '48 hours before'], ['Large-format printer', 'Office', 'Ines R.', 'Calendar'], ['Light table', 'North windows', 'Anyone', 'First come']),
        head('Opening the studio'),
        number('Switch on the main breaker by the door.'),
        number('Open both skylights unless it is raining.'),
        number('Start the kettle. This step is not optional.'),
        number('Check the booking sheet for the kiln and press.'),
        head('Membership'),
        text('Pay what you can, reviewed every season. New members shadow a regular for their first two visits.')
      ]
    }
  ];

  const items = Object.freeze(
    PAGES.map(({ id, name, group, about, inside, words }) => ({
      id,
      name,
      group,
      about,
      inside,
      words,
      pictures: 1
    }))
  );
  const find = id => {
    const found = PAGES.find(page => page.id === id);
    if (!found) throw new Error('This template was not found.');
    return found;
  };
  const source = id => {
    const { name, icon, cover, blocks } = find(id);
    return { name, icon, cover, blocks: blocks() };
  };
  const dateOf = (from, now) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + from);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  };
  // The short forms above become the parts that a page keeps.
  function ready(block, now) {
    if (block.type === 'tracker')
      return {
        type: 'tracker',
        data: {
          rows: block.rows.map(({ from, ...row }) => ({
            ...row,
            date: dateOf(from, now)
          }))
        }
      };
    if (block.type !== 'board') return block;
    const columns = Object.keys(block.columns).map((name, at) => ({
      id: `column-${at + 1}`,
      name
    }));
    return {
      type: 'board',
      data: {
        columns,
        cards: columns.flatMap(({ id, name }) =>
          block.columns[name].map(([card, who]) => ({
            columnId: id,
            text: card,
            who
          }))
        )
      }
    };
  }

  // Adds the page to a workspace. A page with the same name gets a number behind it.
  function addTo(service, workspace, id, { now = new Date() } = {}) {
    const { name, icon, cover, blocks } = find(id);
    const taken = new Set(workspace.pages.map(page => page.title.toLowerCase()));
    let title = name;
    for (let count = 2; taken.has(title.toLowerCase()); count += 1) title = `${name} ${count}`;
    let next = service.addPage(workspace, { title });
    const pageId = next.pages.at(-1).id;
    for (const block of blocks()) next = service.addBlock(next, pageId, ready(block, now));
    return {
      workspace: service.setLooks(next, pageId, {
        icon,
        cover: { kind: 'drawn', id: cover }
      }),
      pageId
    };
  }

  // Adds a page made from an imported template. Its parts were already turned into plain text when it was opened.
  function addImported(service, workspace, made) {
    if (!made || !Array.isArray(made.blocks)) throw new Error('This template could not be opened.');
    const name = String(made.title || 'Imported template').trim().slice(0, 200) || 'Imported template';
    const taken = new Set(workspace.pages.map(page => page.title.toLowerCase()));
    let title = name;
    for (let count = 2; taken.has(title.toLowerCase()); count += 1) title = `${name} ${count}`;
    let next = service.addPage(workspace, { title });
    const pageId = next.pages.at(-1).id;
    for (const block of made.blocks) {
      if (!['heading', 'paragraph', 'bullet', 'numbered', 'table'].includes(block?.type)) continue;
      next = service.addBlock(next, pageId, block.type === 'table' ? { type: 'table', rows: block.rows } : { type: block.type, content: block.content });
    }
    return { workspace: next, pageId };
  }

  return Object.freeze({ items, source, addTo, addImported });
});
