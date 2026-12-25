# Each beat = (spoken text, on-screen Tanglish caption). "|" splits caption phrases; counts must match.
S=[
("hook","Intro",[
("Claude open చేసి, hi అని type చేసి,| close చేసేస్తున్నారా?| అయితే మీరు ten percent కూడా వాడట్లేదు!","Claude open chesi, hi ani type chesi,|close chesesthunnara?|Aithe meeru 10% kuda vaadatledu!"),
("ఈ videoలో zero నుంచి pro వరకు,| step by step నేర్చుకుందాం.","Ee video lo zero nunchi pro varaku,|step by step nerchukundam."),
("ఒకే example తో వెళ్దాం.| అమ్మ ఇంట్లో ఆవకాయ పచ్చడి చేస్తుంది.| దాన్ని చిన్న business గా మార్చాలి.| మన helper, Claude!","Oke example tho veldam.|Amma intlo avakaya pachadi chestundi.|Daanni chinna business ga marchali.|Mana helper, Claude!")]),
("what","Claude ante enti?",[
("Claude అంటే Anthropic అనే company తయారు చేసిన AI assistant.| ChatGPT, Gemini లాంటిదే.","Claude ante Anthropic ane company tayaru chesina AI assistant.|ChatGPT, Gemini lantide."),
("Browser లో, phone app లో, computer app లో,| మూడు చోట్లా వాడొచ్చు.","Browser lo, phone app lo, computer app lo,|moodu chotla vaadochu."),
("First, free plan తో start చేయండి.| Chat, web search, files, కొంత limit వరకు free.| కొన్ని advanced features కి మాత్రం paid plan కావాలి.| అవి ఏవో నేను చెప్తూ ఉంటాను.","First, FREE plan tho start cheyandi.|Chat, web search, files, kontha limit varaku free.|Konni advanced features ki matram paid plan kavali.|Avi evo nenu chepthu untanu.")]),
("chat","First chat: ela adagali?",[
("Step one, chat.| పచ్చడికి పేరు చెప్పు, అని అడిగితే,| ఏదో common list వస్తుంది.","Step 1, CHAT.|Pachadiki peru cheppu, ani adigithe,|edo common list vasthundi."),
("ఇలా అడగండి.| మా అమ్మ గుంటూరు style ఆవకాయ చేస్తుంది.| Customers, city లో ఉండే students.| Telugu touch ఉన్న five short names ఇవ్వు.","Ila adagandi.|Maa amma Guntur style avakaya chestundi.|Customers, city lo unde students.|Telugu touch unna 5 short names ivvu."),
("First answer దగ్గర ఆగకండి.| రెండోది బాగుంది, ఇంకా simple చెయ్, అని చెప్పండి.| Claude తో magic అంతా, ఈ follow up లోనే ఉంది!","First answer daggara aagakandi.|Rendodi bagundi, inka simple chey, ani cheppandi.|Claude tho magic antha, ee follow-up lone undi!")]),
("models","Ae model vaadali?",[
("Claude లో వేరే వేరే models ఉంటాయి.| దీన్ని vehicles లా అనుకోండి.","Claude lo vere vere models untayi.|Deenni vehicles la anukondi."),
("Haiku అంటే scooter. Fast, చిన్న పనులకి.| Sonnet అంటే car. రోజువారీ పనులకి.| Opus అంటే lorry. పెద్ద, కష్టమైన పనులకి.","HAIKU ante scooter. Fast, chinna panulaki.|SONNET ante car. Rojuvari panulaki.|OPUS ante lorry. Pedda, kashtamaina panulaki."),
("పాలు తేవడానికి lorry అక్కర్లేదు కదా?| Heavy model వాడితే, మీ limit కూడా fast గా అయిపోతుంది.| మీ plan ని బట్టి, కనిపించే models మారతాయి.","Paalu tevadaniki lorry akkarledu kada?|Heavy model vaadithe, mee limit kuda fast ga aipothundi.|Mee plan ni batti, kanipinche models marathayi.")]),
("files","Files & photos ivvadam",[
("Step two, files.| అమ్మ orders అన్నీ notebook లో రాస్తుంది.| ఆ page photo తీసి, Claude కి ఇవ్వండి.","Step 2, FILES.|Amma orders anni notebook lo raasthundi.|Aa page photo teesi, Claude ki ivvandi."),
("దీన్ని table గా మార్చు,| ఏ పచ్చడి ఎక్కువ అమ్ముడవుతోందో చెప్పు, అని అడగండి.","Deenni table ga marchu,|ae pachadi ekkuva ammudavuthondo cheppu, ani adagandi."),
("Table ready, answer కూడా ready.| కానీ handwriting ని తప్పుగా చదవొచ్చు.| So numbers ఒకసారి మీరే check చేయండి.","Table ready, answer kuda ready.|Kani handwriting ni thappuga chadavochu.|So numbers okasari meere check cheyandi.")]),
("artifact","Artifacts",[
("Step three, artifacts.| Chat లో text కాదు,| వాడగలిగే నిజమైన వస్తువు తయారవుతుంది.","Step 3, ARTIFACTS.|Chat lo text kaadu,|vaadagalige nijamaina vasthuvu tayaravuthundi."),
("Example, price calculator తయారు చెయ్.| Jar size, quantity, delivery charge వేస్తే,| total రావాలి, అని చెప్పండి.","Example, price calculator tayaru chey.|Jar size, quantity, delivery charge vesthe,|total raavali, ani cheppandi."),
("Chat పక్కనే calculator open అవుతుంది!| Colour మార్చు, WhatsApp button పెట్టు,| అని చెప్తూ improve చేయొచ్చు.","Chat pakkane calculator open avuthundi!|Colour marchu, WhatsApp button pettu,|ani chepthu improve cheyochu."),
("First అది మీకు మాత్రమే కనిపిస్తుంది.| Share చేస్తేనే, వేరే వాళ్ళు చూడగలరు.","First adi meeku matrame kanipisthundi.|Share chesthene, vere vallu chudagalaru.")]),
("docs","Excel, PPT, Word files",[
("Artifacts తో పాటు, ready made files కూడా తీసుకోవచ్చు.| Excel sheet, PPT, Word document, PDF.","Artifacts tho paatu, ready-made files kuda teesukovachu.|Excel sheet, PPT, Word document, PDF."),
("Example, stall పెట్టడానికి college permission కావాలి.| Five slides PPT చెయ్,| product, price, safety, photos, contact, అని చెప్పండి.","Example, stall pettadaniki college permission kavali.|5 slides PPT chey,|product, price, safety, photos, contact, ani cheppandi."),
("File download చేసి, మీ laptop లో open చేయండి.| చిన్న మార్పులు మీరే చేసుకోవచ్చు.","File download chesi, mee laptop lo open cheyandi.|Chinna maarpulu meere chesukovachu.")]),
("project","Projects",[
("Step four, projects.| ప్రతి కొత్త chat లో, మా business ఇది,| మా prices ఇవి, అని మళ్ళీ మళ్ళీ చెప్పాలా?","Step 4, PROJECTS.|Prathi kotha chat lo, maa business idi,|maa prices ivi, ani malli malli cheppala?"),
("అక్కర్లేదు! Amma Pickles అని ఒక project create చేయండి.| Price list, recipes, customer questions, అందులో పెట్టండి.| Polite గా, Telugu లో reply ఇవ్వు, అని instructions రాయండి.","Akkarledu! Amma Pickles ani oka project create cheyandi.|Price list, recipes, customer questions, andulo pettandi.|Polite ga, Telugu lo reply ivvu, ani instructions raayandi."),
("ఇక ఆ project లో ప్రతి chat కి,| ఇవన్నీ ముందే తెలుసు!| Free లో కూడా కొన్ని projects చేసుకోవచ్చు.","Ika aa project lo prathi chat ki,|ivanni munde telusu!|Free lo kuda konni projects chesukovachu.")]),
("memory","Memory",[
("Project ఒక్క business ని గుర్తుపెట్టుకుంటుంది.| Memory మాత్రం, మిమ్మల్ని గుర్తుపెట్టుకుంటుంది.","Project okka business ni gurthupettukuntundi.|MEMORY matram, mimmalni gurthupettukuntundi."),
("నాకు answers Tanglish లో, short గా కావాలి, అని ఒకసారి చెప్తే,| next chats లో కూడా అది use అవ్వచ్చు.","Naaku answers Tanglish lo, short ga kavali, ani okasari chepthe,|next chats lo kuda adi use avvachu."),
("ఏం గుర్తుందో settings లో చూడొచ్చు.| వద్దు అనుకుంటే, memory off కూడా చేయొచ్చు.| Control మీ చేతిలోనే!","Em gurthundo settings lo chudochu.|Vaddu anukunte, memory OFF kuda cheyochu.|Control mee chethilone!")]),
("research","Web Search & Research",[
("Step five, web search.| ఈరోజు మామిడికాయ rate ఎంత? లాంటి latest విషయాలకి,| search on చేయండి.","Step 5, WEB SEARCH.|Eeroju mamidikaya rate entha? lanti latest vishayalaki,|search ON cheyandi."),
("ఇంకా deep గా కావాలంటే, Research.| ఇది paid plans లో వస్తుంది.| చాలా websites చదివి, sources తో report ఇస్తుంది.","Inka deep ga kavalante, RESEARCH.|Idi paid plans lo vasthundi.|Chala websites chadivi, sources tho report isthundi."),
("Example, ఇంట్లో food business కి license rules ఏంటి?| Report చదవండి, కానీ last లో official website లో confirm చేసుకోండి.","Example, intlo food business ki license rules enti?|Report chadavandi, kani last lo official website lo confirm chesukondi.")]),
("connect","Connectors",[
("Step six, connectors.| Claude ని మీ apps తో కలపడం.| Gmail, Google Drive, Calendar లాంటివి.","Step 6, CONNECTORS.|Claude ni mee apps tho kalapadam.|Gmail, Google Drive, Calendar lantivi."),
("ఈ week వచ్చిన order mails అన్నీ చూసి,| pending list ఇవ్వు, అని అడగొచ్చు.| Copy paste అవసరమే లేదు!","Ee week vachina order mails anni chusi,|pending list ivvu, ani adagochu.|Copy-paste avasarame ledu!"),
("ఒక్క జాగ్రత్త.| అవసరమైన app మాత్రమే connect చేయండి.| Mail పంపే ముందు, ఒకసారి చదివి approve చేయండి.","Okka jagratha.|Avasaramaina app matrame connect cheyandi.|Mail pampe mundu, okasari chadivi approve cheyandi.")]),
("skills","Skills",[
("Step seven, skills.| అమ్మ కొత్త helper కి ఒకసారి recipe నేర్పిస్తుంది.| తర్వాత ప్రతిసారీ చెప్పక్కర్లేదు.","Step 7, SKILLS.|Amma kotha helper ki okasari recipe nerpisthundi.|Tarvata prathi saari cheppakkarledu."),
("Skill కూడా అంతే.| మన bill ఎలా ఉండాలి, logo ఎక్కడ, tax ఎలా,| ఒకసారి skill గా save చేస్తే,| ప్రతిసారీ same style లో bill వస్తుంది.","Skill kuda anthe.|Mana bill ela undali, logo ekkada, tax ela,|okasari skill ga save chesthe,|prathi saari same style lo bill vasthundi."),
("తేడా గుర్తుపెట్టుకోండి.| Project అంటే, విషయం తెలియడం.| Skill అంటే, పని చేసే పద్ధతి తెలియడం.","Theda gurthupettukondi.|PROJECT ante, vishayam teliyadam.|SKILL ante, pani chese paddhathi teliyadam.")]),
("cowork","Cowork & Scheduled tasks",[
("ఇప్పుడు pro level! Cowork.| ఇది paid plans లో ఉంటుంది.| ఇక్కడ Claude answer మాత్రమే కాదు,| పెద్ద పనిని step by step పూర్తి చేస్తుంది.","Ippudu PRO level! COWORK.|Idi paid plans lo untundi.|Ikkada Claude answer matrame kaadu,|pedda panini step by step poorthi chestundi."),
("Example, fifty bills ఇచ్చి,| month wise ఖర్చుల sheet, ఒక summary తయారు చెయ్, అని చెప్పండి.| మీరు వేరే పని చూసుకోవచ్చు.","Example, 50 bills ichi,|month-wise kharchula sheet, oka summary tayaru chey, ani cheppandi.|Meeru vere pani chusukovachu."),
("Scheduled task కూడా పెట్టొచ్చు.| ప్రతి Monday ఉదయం, last week sales report ready!","Scheduled task kuda pettochu.|Prathi Monday udayam, last week sales report ready!")]),
("code","Claude Code",[
("Next, Claude Code. ఇది కూడా paid.| మీ project files చదివి, code రాసి, run చేసి,| errors కూడా fix చేస్తుంది.","Next, CLAUDE CODE. Idi kuda paid.|Mee project files chadivi, code raasi, run chesi,|errors kuda fix chestundi."),
("Amma Pickles కి order website కావాలి.| First plan mode లో, plan అడగండి.| Plan నచ్చితేనే, build చేయమనండి.","Amma Pickles ki order website kavali.|First PLAN MODE lo, plan adagandi.|Plan nachithene, build cheyamanandi."),
("CLAUDE dot md అని ఒక file ఉంటుంది.| మన project rules అందులో రాస్తే,| ప్రతి session లో Claude అది ముందే చదువుతుంది.","CLAUDE.md ani oka file untundi.|Mana project rules andulo raasthe,|prathi session lo Claude adi munde chaduvuthundi.")]),
("limits","Limits & Safety",[
("Limits గురించి తెలుసుకోండి.| Paid plans లో కూడా, five hours కి ఒక limit,| week కి ఒక limit ఉంటుంది.","Limits gurinchi telusukondi.|Paid plans lo kuda, 5 hours ki oka limit,|week ki oka limit untundi."),
("Save చేయడానికి three tips.| కొత్త topic కి కొత్త chat.| చిన్న పనికి చిన్న model.| Questions అన్నీ ఒకే message లో.","Save cheyadaniki 3 tips.|Kotha topic ki KOTHA CHAT.|Chinna paniki CHINNA MODEL.|Questions anni OKE MESSAGE lo."),
("Safety కూడా ముఖ్యం.| OTP, password, bank details ఎప్పుడూ ఇవ్వకండి.| Claude కూడా తప్పు చెప్పొచ్చు, important విషయాలు check చేయండి.","Safety kuda mukhyam.|OTP, password, bank details eppudu ivvakandi.|Claude kuda thappu cheppochu, important vishayalu check cheyandi.")]),
("plan","7 days: Zero to Pro",[
("ఇప్పుడు మీ seven day plan!| Day one, chat, follow ups.| Day two, files, photos.","Ippudu mee 7-day plan!|Day 1, chat, follow-ups.|Day 2, files, photos."),
("Day three, ఒక artifact.| Day four, మీ first project.| Day five, web search, connectors.","Day 3, oka artifact.|Day 4, mee first project.|Day 5, web search, connectors."),
("Day six, ఒక skill.| Day seven, మీ నిజమైన పని ఒకటి, start to finish పూర్తి చేయండి.","Day 6, oka skill.|Day 7, mee nijamaina pani okati, start to finish poorthi cheyandi."),
("Features, plans మారుతూ ఉంటాయి.| కానీ clear గా అడగడం, check చేయడం, ఈ రెండూ ఎప్పటికీ పనికొస్తాయి.| మీ first project ఏంటో comment లో రాయండి. Thank you!","Features, plans maruthu untayi.|Kani clear ga adagadam, check cheyadam, ee rendu eppatiki panikosthayi.|Mee first project ento comment lo raayandi. Thank you!")]),
]
