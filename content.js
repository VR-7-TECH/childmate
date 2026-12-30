const programmes=[
  {name:['Day Care','డే కేర్'],
   text:['Care beyond the classroom, with time for rest, familiar routines and play. Tell us the hours you need and ask how we can help your child settle in.','ఆట, విశ్రాంతి, చిన్నారికి అలవాటైన దినచర్యకు అనువుగా సంరక్షణ. మీకు ఏ సమయాల్లో డే కేర్ అవసరమో చెప్పండి. మీ చిన్నారి అలవాటు పడేందుకు ఎలా సహాయపడగలమో కలిసి మాట్లాడుకుందాం.'],
   idea:['Let a favourite teddy join your evening routine. Can your little one show teddy how to get ready for bed?','బొమ్మను కూడా నిద్రకు సిద్ధం చేద్దామా అని మీ చిన్నారిని అడగండి. నిద్రపోయే ముందు ఏం చేస్తారో బొమ్మకు చూపించనివ్వండి.']},
  {name:['Play Group','ప్లే గ్రూప్'],
   text:['A first taste of playing alongside other children. Simple games and shared toys give little ones a chance to try new words, take turns and make friends.','తోటి పిల్లలతో కలసి ఆడుకునే తొలి అనుభవం. బొమ్మలు పంచుకుంటూ, తమ వంతు కోసం ఆగుతూ పిల్లలు కొత్త మాటలు నేర్చుకుంటారు. స్నేహితులను సంపాదించుకుంటారు.'],
   idea:['Roll a soft ball back and forth. Say “my turn” and “your turn”, then let your child lead the game.','మెత్తని బంతిని ఒకరి నుంచి మరొకరికి దొర్లించండి. “నా వంతు”, “నీ వంతు” అంటూ ఆడండి. తర్వాత మీ చిన్నారినే ఆట నడిపించనివ్వండి.']},
  {name:['Nursery','నర్సరీ'],
   text:['Children start noticing patterns in colours, sounds and shapes. Drawing and pretend play give them ways to show what they see and find words for it.','పిల్లలు రంగులు, శబ్దాలు, ఆకారాల్లో పోలికలు గమనిస్తారు. బొమ్మలు వేస్తూ, పాత్రలు పోషిస్తూ తాము చూసిన వాటిని తమ మాటల్లో చెబుతారు.'],
   idea:['Pick a colour and go on a colour hunt together. How many things in your kitchen match that colour?','ఒక రంగును ఎంచుకోండి. మీ వంటగదిలో ఆ రంగులో ఎన్ని వస్తువులు కనిపిస్తాయో ఇద్దరూ కలిసి వెతకండి.']},
  {name:['LKG','ఎల్‌కేజీ'],full:['Lower Kindergarten','లోయర్ కిండర్‌గార్టెన్'],
   text:['Stories become a chance to listen for letter sounds. Sorting and counting help children connect early number ideas to things they can see and touch.','కథలు వింటూ పిల్లలు అక్షరాల శబ్దాలను గుర్తించడం నేర్చుకుంటారు. వస్తువులను వేరు చేసి లెక్కిస్తూ సంఖ్యలను అర్థం చేసుకుంటారు.'],
   idea:['Set the table together. Ask how many plates you need and what happens if one more friend joins you.','ఇద్దరూ కలిసి భోజనానికి పళ్లాలు పెట్టండి. ఎన్ని కావాలి? ఇంకో స్నేహితుడు వస్తే ఎన్ని కావాలి? అని అడగండి.']},
  {name:['UKG','యూకేజీ'],full:['Upper Kindergarten','అప్పర్ కిండర్‌గార్టెన్'],
   text:['Getting ready for primary school means more than letters and numbers. Children also practise explaining an idea, following a sequence and trying a task independently.','ప్రాథమిక పాఠశాలకు సిద్ధమవుతూ పిల్లలు అక్షరాలు, అంకెలతో పాటు తమ ఆలోచనలను వివరించడం, పనులను క్రమంగా చేయడం, సొంతంగా ప్రయత్నించడం నేర్చుకుంటారు.'],
   idea:['Ask your child to tell you how to pack a school bag. Follow the steps they give you, then check together for anything missing.','స్కూల్ బ్యాగ్ ఎలా సర్దాలో మీ చిన్నారిని చెప్పమని అడగండి. చెప్పిన క్రమంలోనే సర్ది ఏమైనా మర్చిపోయారా అని కలిసి చూడండి.']}
];
const photos=[
 ['entrance','Welcome to Kuntloor','మా స్కూల్‌కి స్వాగతం','Look for the reading elephant at our entrance on Road No. 6.','రోడ్ నం. 6లో మా స్కూల్ ప్రవేశద్వారం దగ్గర పుస్తకం చదివే ఏనుగు బొమ్మ కనిపిస్తుంది.'],
 ['room','The classroom','తరగతి గది','Child-sized chairs, an alphabet mat and a digital screen.','చిన్న కుర్చీలు, అక్షరాల మ్యాట్, డిజిటల్ స్క్రీన్ ఉన్న తరగతి గది.'],
 ['puppets','Story time','కథల సమయం','Animal puppets sit beside the round activity table.','గుండ్రటి బల్ల పక్కన జంతువుల చేతి బొమ్మలు.'],
 ['blossom','A tree in bloom','పూల చెట్టు','Dozens of folded paper flowers fill the branches.','కాగితంతో చేసిన రంగురంగుల పూలతో నిండిన చెట్టు.'],
 ['activity','Hands-on play','ఆడుతూ నేర్చుకుందాం','Toy fruit, puzzles and counting beads around a small table.','చిన్న బల్లపై పండ్ల బొమ్మలు, పజిల్స్, లెక్కించడానికి పూసలు.'],
 ['counting','Counting corner','లెక్కల ఆట','Can you spot the numbered cones on the yellow table?','పసుపు రంగు బల్లపై అంకెలు ఉన్న కోన్లు కనిపిస్తున్నాయా?'],
 ['week','Days and numbers','రోజులు, అంకెలు','A pair of colourful caterpillars show the days of the week and numbers up to twenty.','రంగుల గొంగళి పురుగుల బొమ్మలపై వారంలో రోజులు, ఇరవై వరకు అంకెలు.'],
 ['hoop','Time to move','ఆటల వేళ','A low basketball hoop for little hands to aim for.','చిన్నారులు ఆడుకోవడానికి తక్కువ ఎత్తులో బాస్కెట్‌బాల్ రింగ్.']
];
const faqs=[
 [['Can my child join during the year?','మధ్యలో అడ్మిషన్ తీసుకోవచ్చా?'],['Yes, we welcome enquiries throughout the year. Tell us which class you’re considering and when you’d like to start so we can check availability.','అవును. ఏడాది పొడవునా అడ్మిషన్ల గురించి అడగవచ్చు. ఏ తరగతిలో, ఎప్పటి నుంచి చేరాలనుకుంటున్నారో చెబితే ఖాళీల వివరాలు తెలియజేస్తాం.'],'availability'],
 [['Which programme is right for my child?','మా పిల్లలకు ఏ తరగతి సరిపోతుంది?'],['Choose a programme above to see what children explore at each stage. If you’re between two classes, call us to discuss your child’s age, previous school experience and the current entry requirements.','పైన ఉన్న తరగతుల్లో ఒక్కో దానిపై నొక్కి పిల్లలు ఏమేం నేర్చుకుంటారో చూడండి. మీ చిన్నారి వయసు, గతంలో చదివిన తరగతి, ప్రవేశానికి కావాల్సిన అర్హతల గురించి మాతో మాట్లాడండి.'],'class'],
 [['What are the fees and timings?','ఫీజులు, సమయాలు ఎలా ఉంటాయి?'],['Ask for the current fee details and timings for the programme you need. If you’re considering Day Care or transport, include those in your enquiry so you can plan for the full cost.','మీరు ఎంచుకున్న తరగతి ఫీజు, సమయాల వివరాలు మమ్మల్ని అడగండి. డే కేర్ లేదా రవాణా కూడా అవసరమైతే ఆ ఖర్చుల గురించి తెలుసుకోండి.'],'fees'],
 [['Does school transport cover my area?','మా ప్రాంతానికి స్కూల్ వాహనం వస్తుందా?'],['Transport is available. Please check the current routes, pick-up points and charges with us before enrolling. Your locality is enough for an initial enquiry.','రవాణా సౌకర్యం ఉంది. చేరే ముందు రూట్లు, పిల్లలను ఎక్కించుకునే చోటు, ఛార్జీల గురించి మాతో మాట్లాడండి. మొదట మీ ప్రాంతం పేరు చెబితే చాలు.'],'transport'],
 [['Can we visit before applying?','అడ్మిషన్‌కు ముందు స్కూల్ చూడవచ్చా?'],['Yes. Contact us to agree on a time. Bring your child to see the rooms and ask about a typical day, how children settle in and how we stay in touch with families.','తప్పకుండా. ముందుగా మమ్మల్ని సంప్రదించి సమయం ఖరారు చేసుకోండి. మీ చిన్నారితో కలిసి వచ్చి గదులు చూడండి. రోజు ఎలా గడుస్తుందో, కొత్త పిల్లలు ఎలా అలవాటు పడతారో, తల్లిదండ్రులకు ఎలా సమాచారం ఇస్తామో అడగండి.'],'visit']
];
const topics={
 visit:[['Plan a visit','స్కూల్ సందర్శన'],['I’d like to visit the school with my child. Could you suggest a convenient day and time?','మా చిన్నారితో కలిసి స్కూల్‌కి వచ్చి చూడాలనుకుంటున్నాం. ఏ రోజు, ఏ సమయానికి రావచ్చు?']],
 class:[['Choose a programme','తరగతి ఎంపిక'],['Could you help me choose the right class and explain the age requirements?','ఏ తరగతి సరిపోతుందో చెప్పగలరా? ప్రవేశానికి కావాల్సిన వయసు వివరాలు తెలుపగలరా?']],
 availability:[['Admissions & availability','అడ్మిషన్లు, ఖాళీలు'],['Could you tell me about available places, start dates and the documents required for admission?','అడ్మిషన్లకు ఖాళీలు, తరగతులు మొదలయ్యే తేదీ, కావాల్సిన పత్రాల వివరాలు చెబుతారా?']],
 fees:[['Fees & timings','ఫీజులు, సమయాలు'],['Could you share the current fees and timings, including any additional charges?','ప్రస్తుత ఫీజులు, అదనపు ఛార్జీలు, సమయాల వివరాలు చెబుతారా?']],
 transport:[['Transport','రవాణా'],['Could you share the school transport routes, pick-up points and charges?','స్కూల్ రవాణా రూట్లు, పిల్లలను ఎక్కించుకునే చోటు, ఛార్జీల వివరాలు చెబుతారా?']],
 other:[['Another question','మరో ప్రశ్న'],['I have a question for your team.','నాకు ఒక సందేహం ఉంది.']]
};

Object.assign(topics,{
 calendar:[['Academic calendar','విద్యా క్యాలెండర్'],['Could you send me the latest term dates, holidays and upcoming events for Kuntloor?','కుంట్లూరు స్కూల్ తరగతుల తేదీలు, సెలవులు, రాబోయే కార్యక్రమాల వివరాలు పంపగలరా?']],
 food:[['Meals & snacks','ఆహారం'],['Could you tell me what to pack for school and explain the current meal arrangements?','స్కూల్‌కి ఏ ఆహారం పంపాలి? భోజన ఏర్పాట్ల గురించి వివరించగలరా?']],
 teacher:[['Talk to a teacher','ఉపాధ్యాయులతో మాట్లాడండి'],['Could you arrange a call with the class teacher?','తరగతి టీచర్‌తో మాట్లాడేందుకు వీలు కల్పించగలరా?']],
 clubs:[['Activities & clubs','కార్యక్రమాలు'],['What movement, arts and group activities are available for this class? Are there any clubs?','ఈ తరగతిలో ఆటలు, కళలు, బృంద కార్యక్రమాలు, క్లబ్‌ల వివరాలు చెప్పగలరా?']]
});
const meals=[
[['Monday','సోమవారం'],['Avocado toast','అవకాడో టోస్ట్'],['Boiled corn','ఉడికించిన మొక్కజొన్న'],['Rice, dal and curd','అన్నం, పప్పు, పెరుగు']],
[['Tuesday','మంగళవారం'],['Ragi malt with banana','అరటిపండుతో రాగి జావ'],['Boiled egg','ఉడికించిన గుడ్డు'],['Rice, leafy vegetables and curd','అన్నం, ఆకుకూర, పెరుగు']],
[['Wednesday','బుధవారం'],['Vegetable upma','కూరగాయల ఉప్మా'],['Seasonal fruits','కాలానుగుణ పండ్లు'],['Chapati with paneer curry','చపాతీ, పనీర్ కూర']],
[['Thursday','గురువారం'],['Banana and peanut butter toast','అరటిపండు, పీనట్ బటర్ టోస్ట్'],['Banana and assorted fruits','అరటిపండు, ఇతర పండ్లు'],['Rice with chicken or egg curry','అన్నం, చికెన్ లేదా గుడ్డు కూర']],
[['Friday','శుక్రవారం'],['Idli with sambar','ఇడ్లీ, సాంబారు'],['Dry fruits','డ్రై ఫ్రూట్స్'],['Vegetable pulao with raita','వెజిటబుల్ పులావ్, రైతా']],
[['Saturday','శనివారం'],['Omelette and toast','ఆమ్లెట్, బ్రెడ్ టోస్ట్'],['Dates and sprouts','ఖర్జూరాలు, మొలకలు'],['Rice with a vegetable dish','అన్నం, కూరగాయల కూర']]
];
const resources=[
 ['calendar','calendar-days','School calendar','స్కూల్ క్యాలెండర్'],
 ['menu','utensils','Weekly meal plan','వారపు ఆహార పట్టిక'],
 ['bus','bus','Bus routes & pick-up','స్కూల్ బస్ మార్గాలు'],
 ['fees','hand-coins','Fees & admissions','ఫీజులు, అడ్మిషన్లు'],
 ['playtime','backpack','Sports, activities & clubs','ఆటలు, కార్యక్రమాలు, క్లబ్‌లు'],
 ['staff','users-round','Teachers & school office','టీచర్లు, స్కూల్ ఆఫీస్']
];

const transcript="<p><b>Narration</b></p><p>[Upbeat music] The right play school matters for your child's development. Look for individual attention, quality teaching and excellent facilities when choosing a play school for your child. Childmate Play School. In the mission of creating future icons. We keep a close eye on every child as they learn through activities. Our qualified and experienced teachers take great care of your little ones. We also have CCTV monitoring. Our programme helps young children develop communication and creative skills and build their knowledge. School transport is available. Admissions open for day care, play group and nursery through Class 2. [On screen: 2025–26] A wonderful choice for your little one's first steps. Childmate Play School, Kuntloor, Hayathnagar. For more information, call 9666 222 590 or 8885 171 426. [Music fades]</p><p><b>On screen</b></p><p>Small chairs face an alphabet tree and letter mats in a sunlit classroom. Two bright caterpillars display numbers and days of the week along a classroom wall. The Childmate Play School logo appears with the school's mission. Learning materials are laid out around an activity table. An illustrated teacher peeks around a sign beside a stack of books. Puppets and learning materials are ready for a classroom activity. Colourful paper flowers cover a handmade tree. Red cones numbered zero to five stand in a row on a yellow table. An animated school bus accompanies the transport announcement. School flags appear behind the 2025–26 admissions notice. A child-sized red basketball hoop stands indoors. Steps lead up to the Kuntloor campus entrance. Two school phone numbers appear over Childmate flags.</p>";
