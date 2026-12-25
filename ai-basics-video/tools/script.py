# Each beat = (spoken text, on-screen Tanglish caption). "|" splits caption phrases; counts must match.
S=[
("hook","Intro",[
("AI, LLM, token,| RAG, agent, MCP!| ఈ words రోజూ వింటున్నాం కదా?","AI, LLM, token,|RAG, agent, MCP!|Ee words roju vintunnam kada?"),
("కానీ ఎవరైనా ఆపి,| RAG అంటే ఏంటి అని అడిగితే?| అంతే, full silent!","Kani evaraina aapi,|RAG ante enti ani adigithe?|Anthe, full silent!"),
("ఈ videoలో అన్నీ simpleగా crack చేద్దాం.| దోశ, మామిడిపండు,| washing machine, UPI,| అన్నీ మన daily life examples తోనే!","Ee video lo anni simple ga crack cheddam.|Dosa, mamidipandu,|washing machine, UPI,|anni mana daily life examples thone!"),
("Coding రాకపోయినా no problem.| Last కి ఈ words మీరే| friends కి explain చేస్తారు.| Let's go!","Coding rakapoyina no problem.|Last ki ee words meere|friends ki explain chestaru.|Let's go!")]),
("ai","AI & Machine Learning",[
("First question.| Normal software కి, AI కి difference ఏంటి?","First question.|Normal software ki, AI ki difference enti?"),
("ఒక దోశ machine ఉందనుకోండి.| రెండు నిమిషాలు కాల్చు, తర్వాత తిప్పు.| మనం రాసిన ruleని అలాగే follow అవుతుంది.| ఇది normal software.","Oka dosa machine undanukondi.|Rendu nimishalu kaalchu, tarvata thippu.|Manam raasina rule ni alage follow avuthundi.|Idi normal software."),
("కానీ పిండి పల్చగా ఉంటే?| పెనం బాగా heat ఎక్కితే?| Rule మారదు, దోశ మాడిపోతుంది!","Kani pindi palchaga unte?|Penam baaga heat ekkithe?|Rule maaradu, dosa maadipothundi!"),
("ఇప్పుడు tiffin center masterని చూడండి.| ఆయన దగ్గర rule book లేదు.| వేల దోశలు వేసి, colour చూసి,| ఎప్పుడు తిప్పాలో నేర్చుకున్నారు.","Ippudu tiffin center master ni chudandi.|Aayana daggara rule book ledu.|Vela dosalu vesi, colour chusi,|eppudu thippalo nerchukunnaru."),
("ఇలా rules రాయకుండా,| examples నుంచి computer నేర్చుకోవడమే,| Machine Learning!","Ila rules rayakunda,|examples nunchi computer nerchukovadame,|Machine Learning!"),
("తెలివి కావాల్సిన పనులు computer తో చేయించడం, AI.| ఆ పెద్ద umbrella కింద ఉన్న ఒక method,| Machine Learning.","Thelivi kavalsina panulu computer tho cheyinchadam, AI.|Aa pedda umbrella kinda unna oka method,|Machine Learning.")]),
("deep","Deep Learning",[
("మరి Deep Learning?| ఒక మామిడిపండు photo తీసుకుందాం.| అది బంగినపల్లా, రసాలా?| Computer ఎలా చెప్తుంది?","Mari Deep Learning?|Oka mamidipandu photo teesukundam.|Adi Banginapalla, Rasala?|Computer ela chepthundi?"),
("ఆ photo చాలా layers గుండా వెళ్తుంది.| First layers, edges, colours చూస్తాయి.","Aa photo chala layers gunda velthundi.|First layers, edges, colours chustayi."),
("Middle layers వాటిని కలిపి,| shape, తొక్క మీద మచ్చలు గుర్తిస్తాయి.","Middle layers vatini kalipi,|shape, thokka meeda machchalu gurthistayi."),
("Last layer అన్నీ కలిపి చెప్తుంది.| ఇది బంగినపల్లి, ninety six percent confidence!","Last layer anni kalipi chepthundi.|Idi Banginapalli, 96% confidence!"),
("తప్పు చెప్తే, లోపల connections కొంచెం adjust అవుతాయి.| ఇలా లక్షల సార్లు జరిగితే, అదే learning.| Layers ఎక్కువ, అందుకే పేరు Deep!","Thappu chepthe, lopala connections konchem adjust avuthayi.|Ila lakshala sarlu jarigithe, ade learning.|Layers ekkuva, anduke peru Deep!")]),
("llm","LLM ante enti?",[
("ఇప్పుడు అసలు hero!| ChatGPT, Claude, Gemini,| వీటి వెనక ఉన్నది LLM.| Large Language Model.","Ippudu asalu hero!|ChatGPT, Claude, Gemini,|veeti venaka unnadi LLM.|Large Language Model."),
("చిన్న game ఆడదాం.| బయట వాన పడుతోంది,| వెళ్ళేటప్పుడు తీసుకెళ్ళు ఒక...| Next word ఏంటి?","Chinna game aadadam.|Bayata vaana paduthondi,|vellettappudu teesukellu oka...|Next word enti?"),
("గొడుగు, అనుకున్నారు కదా?| మీరు next word guess చేశారు.| LLM చేసేది కూడా exactly ఇదే!","Godugu, anukunnaru kada?|Meeru next word guess chesaru.|LLM chesedi kuda exactly ide!"),
("కోట్ల పేజీల text చదివి,| next ఏ word వచ్చే chance ఎక్కువో calculate చేస్తుంది.| ఒక word, తర్వాత ఇంకో word,| అలా full answer ready!","Kotla pageela text chadivi,|next ae word vache chance ekkuvo calculate chestundi.|Oka word, tarvata inko word,|ala full answer ready!"),
("అంటే usualగా అది answerని copy చేయట్లేదు.| ప్రతిసారీ fresh గా రాస్తోంది.| ఈ ఒక్క point గుర్తుపెట్టుకోండి!","Ante usual ga adi answer ni copy cheyatledu.|Prathi saari fresh ga raasthondi.|Ee okka point gurthupettukondi!")]),
("token","Token & Context Window",[
("నిజానికి LLM words చూడదు.| ముక్కలు చూస్తుంది.| ఆ ముక్క పేరే, token!","Nijaniki LLM words chudadu.|Mukkalu chustundi.|Aa mukka pere, token!"),
("చిన్న word ఒకే token అవ్వచ్చు.| పెద్ద word మూడు, నాలుగు ముక్కలు అవ్వచ్చు.| Telugu కి usualగా English కంటే ఎక్కువ tokens పడతాయి.","Chinna word oke token avvachu.|Pedda word moodu, naalugu mukkalu avvachu.|Telugu ki usual ga English kante ekkuva tokens padathayi."),
("Auto meter kilometers count చేసినట్టు,| AI companies tokens count చేస్తాయి.| మీరు పంపినవీ, అది రాసినవీ, రెండూ!","Auto meter kilometers count chesinattu,|AI companies tokens count chestayi.|Meeru pampinavi, adi raasinavi, rendu!"),
("Next, context window.| ఒక చిన్న table imagine చేసుకోండి.| AI ఒకేసారి చూడగలిగే papers అన్నీ,| ఆ table మీదే ఉండాలి.","Next, context window.|Oka chinna table imagine chesukondi.|AI okesari chudagalige papers anni,|aa table meede undali."),
("Table full అయితే,| పాత papers కింద పడిపోతాయి.| అందుకే చాలా పెద్ద chat లో,| మీరు first చెప్పింది AI మర్చిపోవచ్చు.","Table full aithe,|paatha papers kinda padipothayi.|Anduke chala pedda chat lo,|meeru first cheppindi AI marchipovachu."),
("Simple tip.| కొత్త topic కి, కొత్త chat!","Simple tip.|Kotha topic ki, kotha chat!")]),
("prompt","Strong Prompt: 4 parts",[
("AI కి మనం ఇచ్చే instruction ఏ prompt.| Instruction clear గా ఉంటే, answer కూడా clear!","AI ki manam iche instruction e prompt.|Instruction clear ga unte, answer kuda clear!"),
("అరకు trip plan చెయ్, అని మాత్రమే అడిగితే,| ఎవరికైనా set అయ్యే basic answer వస్తుంది.","Araku trip plan chey, ani matrame adigithe,|evarikaina set ayye basic answer vasthundi."),
("So, నాలుగు parts లో రాద్దాం.| Number one, పని.| అరకు trip plan చెయ్.","So, naalugu parts lo raaddam.|Number one, PANI.|Araku trip plan chey."),
("Number two, background.| మేము నలుగురు students,| Vizag నుంచి train లో వెళ్తాం.","Number two, BACKGROUND.|Memu naluguru students,|Vizag nunchi train lo veltham."),
("Number three, limits.| రెండు రోజులు,| మనిషికి మూడు వేలు దాటకూడదు.","Number three, LIMITS.|Rendu rojulu,|manishiki moodu velu daatakudadu."),
("Number four, format.| Hour by hour table లో ఇవ్వు,| last లో total ఖర్చు చూపించు.","Number four, FORMAT.|Hour by hour table lo ivvu,|last lo total kharchu chupinchu."),
("పని, background, limits, format!| ఈ నాలుగూ ఉంటే,| same AI చాలా better answer ఇస్తుంది.","Pani, background, limits, format!|Ee naalugu unte,|same AI chala better answer isthundi.")]),
("halluc","Hallucination: 3 rules",[
("కానీ careful!| AI కొన్నిసార్లు తప్పుని కూడా,| full confidence తో చెప్తుంది.| దీన్నే hallucination అంటారు.","Kani careful!|AI konnisarlu thappu ni kuda,|full confidence tho chepthundi.|Deenne hallucination antaru."),
("Example, మా ఊరికి last bus ఎప్పుడు? అని అడిగారు.| AI టక్కున చెప్పింది,| రాత్రి nine forty!","Example, maa ooriki last bus eppudu? ani adigaru.|AI takkuna cheppindi,|raathri 9:40!"),
("మీరు bus stand కి వెళ్తే,| అసలు ఆ time కి bus ఏ లేదు!| ఎందుకంటే, అది next word guess చేస్తుంది.| నిజమా కాదా అని, దానంతట అది check చేయకపోవచ్చు.","Meeru bus stand ki velthe,|asalu aa time ki bus e ledu!|Endukante, adi next word guess chestundi.|Nijama kaada ani, daanantata adi check cheyakapovachu."),
("So, three rules.| One, source అడగండి.| ఆ link open చేసి చూడండి.","So, three rules.|One, SOURCE adagandi.|Aa link open chesi chudandi."),
("Two, names, dates, numbers,| వీటిని ఎప్పుడూ వేరే చోట check చేయండి.","Two, names, dates, NUMBERS,|veetini eppudu vere chota check cheyandi."),
("Three, health, డబ్బు, law,| ఇలాంటి వాటిలో final decision, experts దే!","Three, health, dabbu, law,|ilanti vaatilo final decision, EXPERTS de!")]),
("cutoff","Training Cutoff & Web Search",[
("ఇంకో limit, training cutoff.| AI చదువు ఒక date దగ్గర ఆగిపోతుంది.","Inko limit, training cutoff.|AI chaduvu oka date daggara aagipothundi."),
("పాత newspaper లాంటిది.| అందులో నిన్నటి match score ఉండదు కదా?","Paatha newspaper lantidi.|Andulo ninnati match score undadu kada?"),
("అందుకే web search!| ఇది on లో ఉంటే, AI ఈరోజు pages వెతికి, చదివి,| అప్పుడు answer చెప్తుంది.| Prices, news, exam dates అడిగేటప్పుడు,| search on లో ఉందో లేదో చూడండి.","Anduke web search!|Idi ON lo unte, AI eeroju pages vethiki, chadivi,|appudu answer chepthundi.|Prices, news, exam dates adigetappudu,|search ON lo undo ledo chudandi.")]),
("multi","Multimodal AI",[
("AI ఇప్పుడు text మాత్రమే కాదు.| Photo, voice, PDF కూడా అర్థం చేసుకుంటుంది.| దీని పేరు, multimodal!","AI ippudu text matrame kaadu.|Photo, voice, PDF kuda artham chesukuntundi.|Deeni peru, multimodal!"),
("Current bill photo తీసి,| ఈ month ఎందుకు ఎక్కువ వచ్చింది? అని అడగొచ్చు.","Current bill photo teesi,|ee month enduku ekkuva vachindi? ani adagochu."),
("అమ్మమ్మ చెప్పిన వంటని voice లో record చేసి,| neat recipe గా మార్చుకోవచ్చు.","Ammamma cheppina vanta ni voice lo record chesi,|neat recipe ga marchukovachu."),
("Forty pages PDF ఇచ్చి,| ten lines లో summary అడగొచ్చు!","40 pages PDF ichi,|10 lines lo summary adagochu!")]),
("diff","AI images & videos",[
("మరి AI images ఎలా create చేస్తుంది?| చాలా image tools వాడే method పేరు,| diffusion.","Mari AI images ela create chestundi?|Chala image tools vaade method peru,|diffusion."),
("Training లో, మంచి photos మీద కొంచెం కొంచెంగా noise కలుపుతారు.| ఆ noiseని ఎలా remove చేయాలో, AI నేర్చుకుంటుంది.","Training lo, manchi photos meeda konchem konchem ga noise kaluputharu.|Aa noise ni ela remove cheyalo, AI nerchukuntundi."),
("మనం, గోదావరిలో పడవ, sunset, అని అడిగితే,| అది full noise తో start అవుతుంది.","Manam, Godavari lo padava, sunset, ani adigithe,|adi full noise tho start avuthundi."),
("Step by step noise తీసేస్తూ,| మన prompt కి match అయ్యే image బయటికి తెస్తుంది.| పొగమంచు కరిగి, నది కనిపించినట్టు!","Step by step noise teesesthu,|mana prompt ki match ayye image bayatiki testundi.|Pogamanchu karigi, nadi kanipinchinattu!"),
("Video కూడా almost same.| కానీ ఒక్క image కాదు, వందల frames,| అన్నీ ఒకదానికొకటి match అవ్వాలి.| అందుకే అది ఇంకా కష్టం.","Video kuda almost same.|Kani okka image kaadu, vandala frames,|anni okadanikokati match avvali.|Anduke adi inka kashtam.")]),
("rag","RAG ante enti?",[
("ఇప్పుడు అందరినీ భయపెట్టే word, RAG!| Retrieval Augmented Generation.| పేరే పెద్దది, matter చాలా simple.","Ippudu andarini bhayapette word, RAG!|Retrieval Augmented Generation.|Pere peddadi, matter chala simple."),
("మీ washing machine లో, E four error వచ్చింది.| Normal AI కి మీ exact model గురించి తెలియకపోవచ్చు.| Guess చేసి చెప్తుంది.","Mee washing machine lo, E4 error vachindi.|Normal AI ki mee exact model gurinchi teliyakapovachu.|Guess chesi chepthundi."),
("RAG లో three steps.| Step one, వెతుకు.| మీ machine manual లో, E four ఉన్న page తీస్తుంది.","RAG lo three steps.|Step one, VETHUKU.|Mee machine manual lo, E4 unna page teesthundi."),
("Step two, కలుపు.| ఆ page ని మీ question తో కలిపి, AI కి ఇస్తుంది.","Step two, KALUPU.|Aa page ni mee question tho kalipi, AI ki isthundi."),
("Step three, రాయి.| ఆ page చూసి answer చెప్తుంది.| Water pipe block అయింది, page forty two చూడండి!","Step three, RAAYI.|Aa page chusi answer chepthundi.|Water pipe block ayindi, page 42 chudandi!"),
("Companies వాళ్ళ own documents మీద| chatbot build చేసేది, ఎక్కువగా ఇలాగే.","Companies valla own documents meeda|chatbot build chesedi, ekkuvaga ilage.")]),
("agent","AI Agent vs Chatbot",[
("Next, AI agent!| Chatbot చెప్తుంది.| Agent చేస్తుంది.| అంతే difference!","Next, AI agent!|Chatbot chepthundi.|Agent chestundi.|Anthe difference!"),
("Sunday, twenty members కి పులిహోర చేయాలి.| Chatbot ని అడిగితే, items list ఇస్తుంది.| మిగతా పని మీదే.","Sunday, 20 members ki pulihora cheyali.|Chatbot ni adigithe, items list isthundi.|Migatha pani meede."),
("Agent కి అదే చెప్తే, first plan వేస్తుంది.| List రాస్తుంది, మూడు apps లో prices check చేస్తుంది,| cart కూడా నింపుతుంది!","Agent ki ade chepthe, first plan vestundi.|List raasthundi, moodu apps lo prices check chestundi,|cart kuda nimputhundi!"),
("చింతపండు stock లేదా? ఆగిపోదు!| వేరే brand వెతుకుతుంది.| Plan, action, check, మళ్ళీ plan.| ఈ loop ఏ agent.","Chinthapandu stock leda? Aagipodu!|Vere brand vethukuthundi.|Plan, action, check, malli plan.|Ee loop e agent."),
("కానీ payment ముందు,| మీ permission అడిగేలా పెట్టుకోండి.| Final button ఎప్పుడూ మన చేతిలోనే ఉండాలి!","Kani payment mundu,|mee permission adigela pettukondi.|Final button eppudu mana chethilone undali!")]),
("mcp","MCP ante enti?",[
("Agent పని చేయాలంటే,| calendar, files, apps, అన్నిటితో connect అవ్వాలి.| అక్కడే వస్తుంది, MCP.| Model Context Protocol.","Agent pani cheyalante,|calendar, files, apps, annitito connect avvali.|Akkade vasthundi, MCP.|Model Context Protocol."),
("UPI రాకముందు గుర్తుందా?| ఒక్కో wallet ది ఒక్కో దారి.| UPI వచ్చాక, ఏ app నుంచైనా, ఏ bank కైనా,| ఒకే system!","UPI raakamundu gurthunda?|Okko wallet di okko daari.|UPI vachaka, ae app nunchaina, ae bank kaina,|oke system!"),
("MCP కూడా AI కి అలాంటిదే.| దాన్ని support చేసే AI apps, tools,| అన్నీ ఒకే పద్ధతిలో connect అవుతాయి.| ఒక్కోదానికి వేరే wiring అక్కర్లేదు!","MCP kuda AI ki alantide.|Daanni support chese AI apps, tools,|anni oke paddhathi lo connect avuthayi.|Okkodaniki vere wiring akkarledu!")]),
("tools","Ae paniki ae tool?",[
("సరే, ఏ పనికి ఏ tool?| First పని చూడండి, తర్వాత tool choose చేసుకోండి.","Sare, ae paniki ae tool?|First pani chudandi, tarvata tool choose chesukondi."),
("Writing, thinking, doubts కోసం,| ChatGPT, Claude, లేదా Gemini.","Writing, thinking, doubts kosam,|ChatGPT, Claude, leda Gemini."),
("Sources తో research కి, Perplexity.| మీ own notes, PDFs మీద చదువుకోవడానికి,| NotebookLM.","Sources tho research ki, Perplexity.|Mee own notes, PDFs meeda chaduvukovadaniki,|NotebookLM."),
("Coding కి, Cursor, GitHub Copilot, Claude Code.| Images, videos కి, Midjourney, Runway, Gemini.","Coding ki, Cursor, GitHub Copilot, Claude Code.|Images, videos ki, Midjourney, Runway, Gemini."),
("ఈ names మారుతూనే ఉంటాయి.| Same question రెండు tools లో అడిగి,| మీకు ఏది నచ్చితే అది వాడండి!","Ee names maruthune untayi.|Same question rendu tools lo adigi,|meeku edi nachithe adi vaadandi!")]),
("student","Students: 3 ways, 2 warnings",[
("Last but important!| Student గా AI ని smart గా వాడే three ways.","Last but important!|Student ga AI ni smart ga vaade three ways."),
("One, first మీరే try చేయండి,| తర్వాత AI ని mistakes వెతకమనండి.| Answer అడగకండి, తప్పు ఎక్కడుందో అడగండి!","One, first meere try cheyandi,|tarvata AI ni mistakes vethakamanandi.|Answer adagakandi, thappu ekkadundo adagandi!"),
("Two, దాన్ని viva examiner గా మార్చండి.| ఈ chapter మీద ten questions,| one by one అడుగు, అని చెప్పండి.","Two, daanni viva examiner ga marchandi.|Ee chapter meeda 10 questions,|one by one adugu, ani cheppandi."),
("Three, మీరే teacher అవ్వండి.| మీకు అర్థమైంది మీ own words లో AI కి చెప్పి,| ఏం miss అయ్యానో అడగండి.","Three, meere teacher avvandi.|Meeku arthamaindi mee own words lo AI ki cheppi,|em miss ayyano adagandi."),
("ఇప్పుడు two warnings!| Aadhaar, OTP, password,| ఇలాంటివి AI chat లో ఎప్పుడూ పెట్టకండి.","Ippudu two warnings!|Aadhaar, OTP, password,|ilantivi AI chat lo eppudu pettakandi."),
("Second, మీరు explain చేయలేని దాన్ని,| మీ పేరుతో submit చేయకండి.| Viva లో question అడిగితే, AI మీ పక్కన ఉండదు!","Second, meeru explain cheyaleni daanni,|mee peru tho submit cheyakandi.|Viva lo question adigithe, AI mee pakkana undadu!")]),
("recap","Quick Recap",[
("Quick recap!| LLM, next word guess చేస్తుంది.| Token, దాని ముక్క.| Context window, దాని table.","Quick recap!|LLM, next word guess chestundi.|Token, daani mukka.|Context window, daani table."),
("RAG అంటే, page తీసి చూసి చెప్పడం.| Agent అంటే, పని చేసి పెట్టడం.| MCP అంటే, అన్నిటికీ ఒకే system.","RAG ante, page teesi chusi cheppadam.|Agent ante, pani chesi pettadam.|MCP ante, annitiki oke system."),
("ఇప్పుడు ఈ words ఎక్కడ విన్నా, మీకు clear!| ఇందులో ఏ word ఇంకా doubt ఉందో,| comment లో రాయండి.| Thank you!","Ippudu ee words ekkada vinna, meeku clear!|Indulo ae word inka doubt undo,|comment lo raayandi.|Thank you!")]),
]
