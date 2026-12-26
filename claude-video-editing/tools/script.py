# Each beat = (spoken text, on-screen Tanglish caption). "|" splits caption phrases; counts must match.
S=[
("hook","Intro",[
("ఈ video ని edit చేసింది ఎవరో తెలుసా?| Human editor కాదు.| Claude!","Ee video ni edit chesindi evaro telusa?|Human editor kaadu.|CLAUDE!"),
("Graphics, captions, music, timing,| అన్నీ code తో తయారయ్యాయి.| Editing software open కూడా చేయలేదు!","Graphics, captions, music, timing,|anni CODE tho tayarayyayi.|Editing software open kuda cheyaledu!"),
("ఇది ఎలా పని చేస్తుంది, మీరు ఎలా చేయాలి,| దీంతో earning ఎలా start చేయాలి,| అన్నీ simple గా చూద్దాం.","Idi ela pani chestundi, meeru ela cheyali,|deentho EARNING ela start cheyali,|anni simple ga chuddam.")]),
("how","Claude ela edit chestundi?",[
("First ఒక నిజం.| Claude మనలా video చూసి, sound వినదు.| మరి ఎలా edit చేస్తుంది?","First oka nijam.|Claude manala video chusi, sound vinadu.|Mari ela edit chestundi?"),
("Step one, మాటలన్నీ text గా మారతాయి, time తో సహా.| Step two, Claude ఆ text చదివి, ఏది ఉంచాలి, ఏది cut చేయాలి, decide చేస్తుంది.","Step 1, maatalanni TEXT ga marathayi, time tho saha.|Step 2, Claude aa text chadivi, cuts decide chestundi."),
("Step three, graphics, captions కోసం code రాస్తుంది.| Step four, tools ఆ code ని final video గా మారుస్తాయి.","Step 3, graphics, captions kosam CODE raasthundi.|Step 4, tools aa code ni final video ga marusthayi."),
("అంటే Claude ఒక director.| నిజమైన కత్తెర, tools చేతిలో ఉంటుంది!","Ante Claude oka DIRECTOR.|Nijamaina kathera, tools chethilo untundi!")]),
("tools","Em tools kavali?",[
("నాలుగు tools చాలు.| Claude Code, ఇది brain. దీనికి paid plan కావాలి.","Naalugu tools chaalu.|CLAUDE CODE, idi brain. Deeniki paid plan kavali."),
("Whisper, మాటల్ని text గా మారుస్తుంది.| FFmpeg, video ని cut చేసి join చేస్తుంది.| ఈ రెండూ free.","WHISPER, maatalni text ga marusthundi.|FFMPEG, video ni cut chesi join chestundi.|Ee rendu free."),
("HyperFrames, లేదా Remotion.| ఇవి code ని motion graphics గా మారుస్తాయి.| HyperFrames open source.| Remotion కి, పెద్ద companies అయితే license చూసుకోవాలి.","HYPERFRAMES, leda REMOTION.|Ivi code ni motion graphics ga marusthayi.|HyperFrames open source.|Remotion ki, pedda companies aithe license chusukovali.")]),
("setup","Setup",[
("Setup భయపడకండి.| Computer లో ఒక folder చేయండి.| అందులో raw video, logo, photos పెట్టండి.","Setup ki bhayapadakandi.|Computer lo oka FOLDER cheyandi.|Andulo raw video, logo, photos pettandi."),
("ఆ folder లో Claude Code open చేసి, ఇలా చెప్పండి.| Video editing కి కావాల్సిన tools check చెయ్,| లేనివి ఎలా install చేయాలో చెప్పు.","Aa folder lo Claude Code open chesi, ila cheppandi.|Video editing ki kavalsina tools check chey,|lenivi ela install cheyalo cheppu."),
("Install చేసే ముందు, permission అడుగుతుంది.| Official tool ఏనా అని చూసి, అప్పుడే yes చెప్పండి.| Original video కి ఒక copy, backup గా ఉంచండి.","Install chese mundu, permission aduguthundi.|Official tool ena ani chusi, appude YES cheppandi.|Original video ki oka copy, BACKUP ga unchandi.")]),
("example","Mana example",[
("ఇప్పుడు example.| కిరణ్ అన్నకి bike repair shop ఉంది.| Chain ఎలా clean చేయాలో, phone లో twelve minutes video తీశాడు.","Ippudu example.|Kiran anna ki bike repair shop undi.|Chain ela clean cheyalo, phone lo 12 min video teesadu."),
("మధ్యలో customer వచ్చాడు, phone మోగింది,| ఒకే మాట మూడు సార్లు చెప్పాడు.","Madhyalo customer vachadu, phone mogindi,|oke maata moodu saarlu cheppadu."),
("మనకి కావాల్సింది, sixty seconds vertical reel.| Clean cuts, captions, tool names, shop logo.","Manaki kavalsindi, 60 seconds vertical REEL.|Clean cuts, captions, tool names, shop logo.")]),
("record","Recording baagunte edit easy",[
("కానీ ముందు recording!| Audio clear గా లేకపోతే, text తప్పు వస్తుంది.| Text తప్పైతే, cuts కూడా తప్పే.","Kani mundu RECORDING!|Audio clear ga lekapothe, text thappu vasthundi.|Text thappaithe, cuts kuda thappe."),
("Mic దగ్గరగా పెట్టండి. Fan off చేయండి.| తప్పు మాట్లాడితే, two seconds ఆగి, మళ్ళీ చెప్పండి.| ఆ gap తో, తప్పు take తీసేయడం easy అవుతుంది.","Mic daggaraga pettandi. Fan OFF cheyandi.|Thappu maatladithe, 2 seconds aagi, malli cheppandi.|Aa GAP tho, thappu take teeseyadam easy.")]),
("prompt","Correct ga ela adagali?",[
("Video edit చెయ్, అని ఒక్క line చెప్తే,| Claude guess చేస్తుంది. మీకు నచ్చదు.","Video edit chey, ani okka line chepthe,|Claude GUESS chestundi. Meeku nachadu."),
("ఐదు విషయాలు చెప్పండి.| Goal, sixty seconds reel.| Audience, కొత్త bike owners.| Style, white background, blue titles.| Keep, chain clean చేసే steps.| Remove, silence, repeats, phone sound.","Aidu vishayalu cheppandi.|GOAL, 60 seconds reel.|AUDIENCE, kotha bike owners.|STYLE, white background, blue titles.|KEEP, chain clean chese steps.|REMOVE, silence, repeats, phone sound."),
("Last లో ఒక magic line.| Edit చేసే ముందు, నాకు plan చూపించు.| ఈ ఒక్క line, చాలా time save చేస్తుంది!","Last lo oka MAGIC LINE.|Edit chese mundu, naaku PLAN chupinchu.|Ee okka line, chala time save chestundi!")]),
("cut","Step 1: Cuts",[
("ముందు cuts.| Claude ఒక cut list ఇస్తుంది.| ఏ second నుంచి ఏ second వరకు ఉంచాలి, ఎందుకు, అని.","Mundu CUTS.|Claude oka CUT LIST isthundi.|Ae second nunchi ae second varaku unchali, enduku, ani."),
("Kiran అన్న మూడు సార్లు చెప్పిన మాటలో, best take ఉంచుతుంది.| Phone మోగిన భాగం, silence, అన్నీ out!","Kiran anna moodu saarlu cheppina maatalo, BEST TAKE unchuthundi.|Phone mogina bhagam, silence, anni OUT!"),
("మీరు list చదివి, ok చెప్పండి.| ఇక్కడ తప్పు పట్టుకుంటే, తర్వాత పని మిగులుతుంది.","Meeru list chadivi, OK cheppandi.|Ikkada thappu pattukunte, tarvata pani miguluthundi.")]),
("caps","Step 2: Captions",[
("తర్వాత captions.| మాట time ముందే తెలుసు కాబట్టి,| ప్రతి word సరిగ్గా sync అవుతుంది.","Tarvata CAPTIONS.|Maata time munde telusu kabatti,|prathi word sync cheyadam easy."),
("కానీ Tanglish లో spelling తప్పులు వస్తాయి.| So ఒక names list ఇవ్వండి.| Kiran, chain lube, sprocket, ఇలాగే రాయాలి, అని.","Kani Tanglish lo spelling thappulu vasthayi.|So oka NAMES LIST ivvandi.|Kiran, chain lube, sprocket, ilage raayali, ani."),
("Two lines కంటే ఎక్కువ వద్దు.| Phone లో చదవగలిగేంత పెద్దగా ఉండాలి.","2 lines kante ekkuva vaddu.|Phone lo chadavagaligentha peddaga undali.")]),
("motion","Step 3: Motion graphics",[
("ఇప్పుడు motion graphics.| Brush అని చెప్పగానే, brush పేరు screen మీద రావాలి.| Step one, two, three, number తో కనిపించాలి.","Ippudu MOTION GRAPHICS.|Brush ani cheppagane, brush peru screen meeda raavali.|Step 1, 2, 3, number tho kanipinchali."),
("ఇవన్నీ web page లాగా, code తో తయారవుతాయి.| Colour నచ్చలేదా? ఒక్క line చెప్తే చాలు,| అన్ని చోట్లా మారుతుంది!","Ivanni web page laaga, code tho tayaravuthayi.|Colour nachaleda? Okka line chepthe chaalu,|anni chotla maruthundi!"),
("ఒక rule గుర్తుపెట్టుకోండి.| ఒక screen మీద, ఒకే idea.| Effects ఎక్కువైతే, video చిన్నపిల్లల cartoon లా ఉంటుంది.","Oka rule gurthupettukondi.|Oka screen meeda, OKE IDEA.|Effects ekkuvaithe, video cartoon la untundi.")]),
("sound","Step 4: Music & Sound",[
("Music, మాట కంటే తక్కువగా ఉండాలి.| Voice వచ్చినప్పుడు, music తగ్గించు, అని చెప్పండి.| దీన్నే ducking అంటారు.","MUSIC, maata kante thakkuvaga undali.|Voice vachinappudu, music thagginchu, ani cheppandi.|Deenne DUCKING antaru."),
("Cinema song వాడకండి, copyright సమస్య వస్తుంది.| YouTube Audio Library లాంటి చోట, licence చూసి తీసుకోండి.","Cinema song vaadakandi, COPYRIGHT samasya vasthundi.|YouTube Audio Library lanti chota, licence chusi teesukondi.")]),
("review","One shot nijama?",[
("మరి one shot లో perfect వస్తుందా?| నిజం చెప్పాలంటే, first version ఒక draft మాత్రమే.| ఈ video కూడా, check చేసి, fix చేసిన తర్వాతే వచ్చింది!","Mari ONE SHOT lo perfect vasthunda?|Nijam cheppalante, first version oka DRAFT matrame.|Ee video kuda, check chesi, fix chesina tarvathe vachindi!"),
("Feedback ఇలా ఇవ్వకండి. బాలేదు, మార్చు.| ఇలా ఇవ్వండి. Twelve second దగ్గర, title logo మీద పడుతోంది, పైకి జరుపు.","Feedback ila ivvakandi. Baaledu, marchu.|Ila ivvandi. 0:12 daggara, title logo meeda paduthondi."),
("Time, problem, solution.| ఈ మూడూ చెప్తే, fix fast గా వస్తుంది.| Final గా, మొత్తం video ని sound తో మీరే చూడండి.","TIME, PROBLEM, SOLUTION.|Ee moodu chepthe, fix fast ga vasthundi.|Final ga, motham video ni sound tho MEERE chudandi.")]),
("limits","Ekkada human kavali?",[
("Claude కి బాగా వచ్చేవి.| Talking videos, explainers, captions, repeat అయ్యే పనులు.","Claude ki baaga vachevi.|Talking videos, explainers, captions, repeat ayye panulu."),
("Human కావాల్సినవి.| పెళ్ళి video లో emotion, comedy timing,| cinema colour, ఏ shot గుండెకి తగులుతుందో, అది మీ taste!","Human kavalsinavi.|Pelli video lo EMOTION, comedy timing,|cinema colour, ae shot gundeki thaguluthundo, adi mee TASTE!")]),
("earn","Earning ela start cheyali?",[
("ఇప్పుడు earning.| Client, Claude కి డబ్బులు ఇవ్వడు.| తన problem solve అయితే ఇస్తాడు.","Ippudu EARNING.|Client, Claude ki dabbulu ivvadu.|Thana PROBLEM solve aithe isthadu."),
("ఇలాంటి services ఇవ్వొచ్చు.| Shops కి reels.| Teachers కి, long class నుంచి short clips.| Podcast కి captions.| Real estate కి property videos.","Ilanti SERVICES ivvochu.|Shops ki reels.|Teachers ki, long class nunchi short clips.|Podcast ki captions.|Real estate ki property videos."),
("ముందు మీ area లో ఒక shop కి, ఒక sample చేయండి.| Before, after చూపించండి.| అదే మీ portfolio!","Mundu mee area lo oka shop ki, oka SAMPLE cheyandi.|BEFORE, AFTER chupinchandi.|Ade mee PORTFOLIO!")]),
("price","Price & Client rules",[
("Price ఎలా చెప్పాలి?| మీ time, tools ఖర్చు, revisions, మూడూ కలపండి.| ఎన్ని revisions free అని ముందే రాసుకోండి.","PRICE ela cheppali?|Mee time, tools kharchu, revisions, moodu kalapandi.|Enni revisions free ani munde raasukondi."),
("ఒక నెలలో లక్షలు వస్తాయి, అని ఎవరైనా చెప్తే నమ్మకండి.| Income, మీ skill, clients, quality మీద ఉంటుంది.","Oka nelalo lakshalu vasthayi ani cheppithe nammakandi.|Income, mee SKILL, clients, quality meeda untundi."),
("Client video వాడే ముందు permission తీసుకోండి.| AI voice లేదా నిజంలా కనిపించే AI scenes ఉంటే,| YouTube లో disclose చేయాలేమో చూడండి.","Client video vaade mundu PERMISSION teesukondi.|AI voice leda nijamla kanipinche AI scenes unte,|YouTube lo DISCLOSE cheyalemo chudandi.")]),
("plan","Mee next step",[
("ఇక మీ వంతు! చిన్నగా start చేయండి.| Today, one minute video record చేయండి.| Tomorrow, cuts, captions మాత్రమే చేయండి.","Ika mee vanthu! Chinnaga start cheyandi.|TODAY, 1 minute video record cheyandi.|TOMORROW, cuts, captions matrame cheyandi."),
("ఈ week లో, graphics add చేయండి.| Next week, ఒక shop కి sample ఇవ్వండి.","Ee WEEK lo, graphics add cheyandi.|NEXT WEEK, oka shop ki sample ivvandi."),
("Claude speed ఇస్తుంది. Taste మాత్రం మీదే!| మీ first video దేని గురించి?| Comment లో రాయండి. Thank you!","Claude SPEED isthundi. TASTE matram meede!|Mee first video deni gurinchi?|Comment lo raayandi. Thank you!")]),
]
