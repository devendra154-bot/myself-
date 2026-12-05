# Script + visual plan for the 10-minute video
# "API అంటే ఏమిటి? AI ఎలా పని చేస్తుంది? Claude తో Video Editing"
#
# Each scene has:
#   vo     : the Telugu/English voiceover sent to ElevenLabs
#   layout : which visual template to use (see build_page.py)
#   items  : on-screen elements; "cue" is a piece of the voiceover text, and the
#            element appears exactly when the voice says it (ElevenLabs timestamps).

PARTS = {0: "", 1: "PART 1 · API", 2: "PART 2 · AI", 3: "PART 3 · CLAUDE", 4: "PART 4 · VIDEO EDITING", 5: "RECAP"}

SCENES = [
  # ---------------- HOOK + INTRO ----------------
  dict(id="hook", part=0, layout="hook",
       vo="ఈ వీడియో మొత్తం... voice, animations, editing... అన్నీ AI తోనే చేశాం. నేను ఒక్క video editing software కూడా open చేయలేదు! ఇది ఎలా సాధ్యం? దానికి మీకు మూడు విషయాలు తెలియాలి. API, AI, మరియు Claude. ఈ పది నిమిషాల్లో ఈ మూడూ చాలా simple గా నేర్చుకుందాం.",
       title="ఈ వీడియో మొత్తం AI తో చేశాం!",
       items=[dict(t="🎙️ Voice", cue="voice"), dict(t="✨ Animations", cue="animations"), dict(t="🎬 Editing", cue="editing..."),
              dict(t="API", cue="API,", big=True), dict(t="AI", cue="AI, మరియు", big=True), dict(t="Claude", cue="Claude.", big=True)]),

  dict(id="intro", part=0, layout="agenda",
       vo="నమస్కారం అందరికీ! DevInventor కి welcome. ఈ రోజు వీడియోలో నాలుగు parts ఉన్నాయి. ఒకటి, API అంటే ఏమిటి. రెండు, AI ఎలా work అవుతుంది. మూడు, Claude ని ఎలా use చేయాలి. నాలుగు, Claude తో videos ఎలా edit చేయొచ్చు. చివరి వరకు చూడండి, ఎందుకంటే last part లో ఈ వీడియో ఎలా తయారైందో behind the scenes చూపిస్తాను.",
       title="ఈ రోజు నేర్చుకునేది",
       items=[dict(t="API అంటే ఏమిటి?", cue="ఒకటి,", n="01"), dict(t="AI ఎలా work అవుతుంది?", cue="రెండు,", n="02"),
              dict(t="Claude ని ఎలా use చేయాలి?", cue="మూడు,", n="03"), dict(t="Claude తో Video Editing", cue="నాలుగు, Claude", n="04")]),

  # ---------------- PART 1 : API ----------------
  dict(id="api-what", part=1, layout="define",
       vo="Part one. API. API అంటే Application Programming Interface. పేరు పెద్దగా ఉంది కానీ concept చాలా simple. API అంటే రెండు software లు ఒకదానితో ఒకటి మాట్లాడుకోవడానికి ఉపయోగించే ఒక messenger.",
       title="API", sub="Application Programming Interface",
       items=[dict(t="App 📱", cue="రెండు software", side="L"), dict(t="App 💻", cue="ఒకదానితో", side="R"), dict(t="Messenger 💬", cue="messenger", mid=True)]),

  dict(id="api-restaurant", part=1, layout="flow",
       vo="ఒక restaurant ని ఊహించుకోండి. మీరు customer, kitchen లో chef ఉన్నాడు. మీరు నేరుగా kitchen లోకి వెళ్ళి వంట చేయరు కదా? మధ్యలో waiter ఉంటాడు. మీరు waiter కి order చెప్తారు, waiter దాన్ని kitchen కి తీసుకెళ్తాడు, chef వంట చేస్తాడు, waiter మళ్ళీ మీ table కి food తీసుకొస్తాడు. ఇక్కడ ఆ waiter నే API.",
       title="Restaurant Example 🍽️",
       nodes=[dict(t="🧑 Customer", cue="customer"), dict(t="🤵 Waiter", cue="మధ్యలో waiter"), dict(t="👨‍🍳 Kitchen", cue="kitchen లో chef")],
       items=[dict(t="📝 Order", cue="order చెప్తారు", dir=">"), dict(t="🍛 Food", cue="food తీసుకొస్తాడు", dir="<"),
              dict(t="Waiter = API", cue="ఇక్కడ ఆ waiter", banner=True)]),

  dict(id="api-reqres", part=1, layout="flow",
       vo="Software భాషలో చెప్పాలంటే, మీ app customer, server kitchen, API waiter. మీరు పంపే order ని Request అంటారు. తిరిగి వచ్చే food ని Response అంటారు. Request, Response. ఈ రెండు words గుర్తుపెట్టుకోండి.",
       title="Software భాషలో",
       nodes=[dict(t="📱 Your App", cue="మీ app"), dict(t="🔌 API", cue="API waiter"), dict(t="🖥️ Server", cue="server kitchen")],
       items=[dict(t="REQUEST ➜", cue="Request అంటారు", dir=">"), dict(t="⬅ RESPONSE", cue="Response అంటారు", dir="<"),
              dict(t="Request ➜ Response", cue="Request, Response.", banner=True)]),

  dict(id="api-examples", part=1, layout="cards",
       vo="మీరు రోజూ APIs use చేస్తున్నారు, మీకు తెలియకుండానే. Weather app open చేస్తే, అది weather server ని API ద్వారా అడుగుతుంది, హైదరాబాద్ లో temperature ఎంత అని. PhonePe లో payment చేస్తే, అది bank కి API call చేస్తుంది. Login with Google button నొక్కితే, Google API మీరు ఎవరో confirm చేస్తుంది. Swiggy లో delivery boy live location కూడా Maps API నుంచే వస్తుంది.",
       title="మీరు రోజూ వాడే APIs",
       items=[dict(t="🌦️", h="Weather App", s="Weather API → 28°C", cue="Weather app"), dict(t="💸", h="UPI Payment", s="Bank / UPI API", cue="PhonePe"),
              dict(t="🔐", h="Login with Google", s="Google Sign-In API", cue="Login with Google"), dict(t="🛵", h="Food Delivery", s="Maps API · live location", cue="Swiggy")]),

  dict(id="api-anatomy", part=1, layout="anatomy",
       vo="ఒక API request లో నాలుగు main parts ఉంటాయి. ఒకటి, Endpoint. అంటే address, request ఎక్కడికి పంపాలి. రెండు, Method. GET అంటే data తీసుకోవడం, POST అంటే data పంపడం. మూడు, API Key. ఇది మీ password లాంటిది, మీరు ఎవరో server కి చెప్తుంది. నాలుగు, Body. మీరు పంపాలనుకునే data.",
       title="API Request లో 4 parts",
       code=["POST https://api.example.com/v1/weather", "Authorization: Bearer sk-••••••••", "", "{ \"city\": \"Hyderabad\" }"],
       items=[dict(t="① Endpoint", s="ఎక్కడికి? (address)", cue="Endpoint", hl=0), dict(t="② Method", s="GET = తీసుకో · POST = పంపు", cue="Method", hl=0),
              dict(t="③ API Key", s="మీ password లాంటిది", cue="API Key", hl=1), dict(t="④ Body", s="పంపే data", cue="Body", hl=3)]),

  dict(id="api-demo", part=1, layout="codewalk",
       vo="ఇప్పుడు ఒక చిన్న Python example చూద్దాం. మొదటి line లో requests అనే library ని import చేస్తాం. తర్వాత endpoint URL రాస్తాం. requests dot get తో request పంపుతాం, params లో city Hyderabad అని ఇస్తాం. తిరిగి వచ్చిన response ని json గా మార్చి, temperature ని print చేస్తాం. అంతే! కేవలం ఐదు lines లో మీరు ఒక API use చేశారు.",
       title="Python లో API Call 🐍",
       code=["import requests", "", "url = \"https://api.example.com/v1/weather\"", "res = requests.get(url, params={\"city\": \"Hyderabad\"})", "data = res.json()", "print(data[\"temperature\"])   # 28"],
       items=[dict(t="library import", cue="requests అనే", line=0), dict(t="endpoint", cue="endpoint URL", line=2), dict(t="request పంపడం", cue="requests dot get", line=3),
              dict(t="JSON గా మార్చడం", cue="json గా", line=4), dict(t="output", cue="print చేస్తాం", line=5), dict(t="5 lines లో API ✅", cue="ఐదు lines", banner=True)]),

  dict(id="api-json", part=1, layout="json",
       vo="Server నుంచి response సాధారణంగా JSON format లో వస్తుంది. JSON అంటే key, value pairs. ఉదాహరణకు, city Hyderabad, temperature twenty eight. మనుషులకీ చదవడానికి easy, computers కీ చదవడానికి easy.",
       title="Response = JSON",
       code=["{", "  \"city\": \"Hyderabad\",", "  \"temperature\": 28,", "  \"condition\": \"Sunny ☀️\"", "}"],
       items=[dict(t="key", cue="key, value"), dict(t="value", cue="value pairs"), dict(t="👀 Humans ✔   🤖 Computers ✔", cue="మనుషులకీ")]),

  dict(id="api-key", part=1, layout="warning",
       vo="ఒక important tip. మీ API key ని ఎప్పుడూ ఎవరికీ share చేయకండి. GitHub లో code upload చేసేటప్పుడు key ని code లో పెట్టకండి. ఎవరైనా మీ key దొంగిలిస్తే, మీ account నుంచి వాళ్ళు use చేస్తారు, bill మాత్రం మీకు వస్తుంది!",
       title="⚠️ API Key = Password",
       items=[dict(t="🚫 ఎవరికీ share చేయకండి", cue="share చేయకండి"), dict(t="🚫 GitHub code లో పెట్టకండి", cue="GitHub"),
              dict(t="💸 Bill మీకే వస్తుంది!", cue="bill మాత్రం")]),

  # ---------------- PART 2 : AI ----------------
  dict(id="ai-what", part=2, layout="compare",
       vo="Part two. AI ఎలా work అవుతుంది? AI అంటే Artificial Intelligence. సాధారణ program లో మనం ప్రతి rule ని మనమే రాస్తాం. కానీ AI లో మనం rules రాయం. Examples ఇస్తాం, AI తనకు తానే patterns నేర్చుకుంటుంది.",
       title="AI = Artificial Intelligence",
       items=[dict(h="Normal Program", t="👨‍💻 Rules మనమే రాస్తాం", s="if temp > 30: print('Hot')", cue="సాధారణ program"),
              dict(h="AI", t="🧠 Examples ఇస్తాం", s="AI తనే patterns నేర్చుకుంటుంది", cue="Examples ఇస్తాం")]),

  dict(id="ai-cat", part=2, layout="cat",
       vo="ఒక చిన్న పిల్లాడికి పిల్లి అంటే ఏమిటో ఎలా నేర్పిస్తాం? Definition చెప్పం. చాలా పిల్లుల photos చూపిస్తాం. కొన్ని రోజుల తర్వాత, ఎప్పుడూ చూడని కొత్త పిల్లిని చూసినా, అది పిల్లి అని గుర్తుపడతాడు. AI కూడా అంతే. దీన్నే Machine Learning అంటారు.",
       title="పిల్లలు ఎలా నేర్చుకుంటారు?",
       items=[dict(t="🐱🐈🐱🐈‍⬛🐱🐈", cue="photos చూపిస్తాం"), dict(t="🐆 ❓ → 'పిల్లి!' ✅", cue="కొత్త పిల్లిని"), dict(t="= Machine Learning", cue="Machine Learning", banner=True)]),

  dict(id="ai-steps", part=2, layout="steps",
       vo="AI తయారవడానికి మూడు steps ఉన్నాయి. Step one, Data. లక్షల కొద్దీ examples collect చేస్తారు. Step two, Training. Model ఆ data ని మళ్ళీ మళ్ళీ చూసి, తప్పులు చేసి, సరిచేసుకుంటూ నేర్చుకుంటుంది. Step three, Prediction. Training అయ్యాక, కొత్త question ఇస్తే answer predict చేస్తుంది.",
       title="AI తయారీ: 3 Steps",
       items=[dict(t="📚", h="Data", s="లక్షల examples", cue="Step one"), dict(t="🔁", h="Training", s="తప్పులు → సరిచేసుకోవడం", cue="Step two"),
              dict(t="🎯", h="Prediction", s="కొత్త question → answer", cue="Step three")]),

  dict(id="ai-nn", part=2, layout="network",
       vo="Model లోపల neural network ఉంటుంది. ఇది మన brain లోని neurons నుంచి inspire అయ్యి తయారు చేసింది. Input layer, hidden layers, output layer. ప్రతి connection కి ఒక weight ఉంటుంది. Training అంటే నిజానికి ఈ కోట్ల weights ని సరైన values కి adjust చేయడమే.",
       title="Neural Network 🧠",
       items=[dict(t="Input layer", cue="Input layer"), dict(t="Hidden layers", cue="hidden layers"), dict(t="Output layer", cue="output layer"),
              dict(t="weight", cue="weight ఉంటుంది"), dict(t="Training = weights adjust చేయడం", cue="Training అంటే", banner=True)]),

  dict(id="ai-llm", part=2, layout="llm",
       vo="ఇప్పుడు ChatGPT, Claude లాంటి chatbots ని Large Language Models, LLMs అంటారు. ఇవి internet లోని books, websites, code నుంచి భారీగా text చదివి train అయ్యాయి. వాటి main పని చాలా simple. Next word ఏది రావాలి అని predict చేయడం.",
       title="LLM = Large Language Model",
       items=[dict(t="📖 Books", cue="books"), dict(t="🌐 Websites", cue="websites"), dict(t="💻 Code", cue="code నుంచి"),
              dict(t="Main పని: Next word predict చేయడం", cue="Next word", banner=True)]),

  dict(id="ai-predict", part=2, layout="predict",
       vo="ఉదాహరణకు, భారతదేశ రాజధాని అని type చేస్తే, next word ఢిల్లీ అని model predict చేస్తుంది. ఇలా ఒక్కో word, నిజానికి ఒక్కో token, predict చేస్తూ పూర్తి answer రాస్తుంది. Simple గా అనిపిస్తుంది, కానీ కోట్ల parameters తో చేసినప్పుడు, అది coding, translation, reasoning అన్నీ చేయగలదు.",
       title="Next Word Prediction",
       prompt="భారతదేశ రాజధాని",
       items=[dict(t="ఢిల్లీ", p=92, cue="ఢిల్లీ అని"), dict(t="ముంబై", p=4, cue="ఢిల్లీ అని"), dict(t="నగరం", p=2, cue="ఢిల్లీ అని"),
              dict(t="token by token ✍️", cue="token,"), dict(t="💻 Coding · 🌍 Translation · 🧩 Reasoning", cue="coding,", banner=True)]),

  dict(id="ai-limits", part=2, layout="warning",
       vo="కానీ AI కి కూడా limitations ఉన్నాయి. కొన్నిసార్లు AI confident గా తప్పు answer చెప్తుంది. దీన్ని hallucination అంటారు. అందుకే important విషయాలు, అంటే facts, numbers, code, ఎప్పుడూ మీరే ఒకసారి check చేయండి.",
       title="⚠️ AI Limitations",
       items=[dict(t="🤥 Confident గా తప్పు చెప్పొచ్చు", cue="confident గా"), dict(t="= Hallucination", cue="hallucination"),
              dict(t="✅ Facts, numbers, code check చేయండి", cue="facts,")]),

  dict(id="ai-api", part=2, layout="flow",
       vo="ఇక్కడే Part one, Part two connect అవుతాయి. ఈ AI models ని మనం API ద్వారా మన apps లో use చేయొచ్చు. మన app ఒక prompt ని request గా పంపుతుంది, AI answer ని response గా పంపుతుంది. Voice కోసం ElevenLabs API, images కోసం image APIs, text కోసం Claude API. AI brain అయితే, API దానికి phone line లాంటిది.",
       title="AI + API 🤝",
       nodes=[dict(t="📱 Your App", cue="మన apps"), dict(t="🔌 API", cue="API ద్వారా"), dict(t="🧠 AI Model", cue="ఈ AI models")],
       items=[dict(t="💬 Prompt ➜", cue="prompt ని", dir=">"), dict(t="⬅ Answer ✨", cue="answer ని", dir="<"),
              dict(t="🎙️ ElevenLabs · 🖼️ Image APIs · 🤖 Claude API", cue="Voice కోసం", banner=True)]),

  # ---------------- PART 3 : CLAUDE ----------------
  dict(id="claude-what", part=3, layout="define",
       vo="Part three. Claude ని ఎలా use చేయాలి? Claude అనేది Anthropic company తయారు చేసిన AI assistant. Claude ని మూడు రకాలుగా use చేయొచ్చు.",
       title="Claude", sub="AI assistant by Anthropic",
       items=[dict(t="💬 Chat", cue="మూడు రకాలుగా", side="L"), dict(t="⌨️ Code", cue="మూడు రకాలుగా", mid=True), dict(t="🔌 API", cue="మూడు రకాలుగా", side="R")]),

  dict(id="claude-ways", part=3, layout="cards",
       vo="ఒకటి, claude dot ai website లేదా mobile app. ఇక్కడ మనం normal గా chat చేయొచ్చు, PDFs, images upload చేసి questions అడగొచ్చు. రెండు, Claude Code. ఇది developers కోసం. Claude నేరుగా మీ project files చదివి, code రాసి, commands run చేస్తుంది. మూడు, Claude API. మీ సొంత app లో Claude ని connect చేయడానికి.",
       title="Claude ని use చేసే 3 మార్గాలు",
       items=[dict(t="💬", h="claude.ai / App", s="Chat · PDFs · Images", cue="ఒకటి,"), dict(t="⌨️", h="Claude Code", s="Files చదివి · code రాసి · commands run", cue="రెండు, Claude Code"),
              dict(t="🔌", h="Claude API", s="మీ సొంత app లో", cue="మూడు, Claude API")]),

  dict(id="claude-start", part=3, layout="terminal",
       vo="Claude Code start చేయడం చాలా easy. Terminal open చేసి, npm install command తో install చేయండి. తర్వాత మీ project folder లోకి వెళ్ళి claude అని type చేయండి. ఇప్పుడు మీరు తెలుగులో కూడా అడగొచ్చు. ఉదాహరణకు, నా website కి ఒక contact form add చేయి అని చెప్తే, Claude files చదివి, code రాసి, మీకు చూపిస్తుంది.",
       title="Claude Code Start చేయడం",
       items=[dict(t="$ npm install -g @anthropic-ai/claude-code", cue="npm install", term=True), dict(t="$ cd my-website", cue="project folder", term=True),
              dict(t="$ claude", cue="claude అని type", term=True), dict(t="> నా website కి ఒక contact form add చేయి", cue="నా website", term=True),
              dict(t="✔ Read index.html · ✔ Added form · ✔ Done", cue="files చదివి", term=True)]),

  dict(id="claude-prompt", part=3, layout="prompt",
       vo="Claude నుంచి best results రావాలంటే, మంచి prompt రాయాలి. మూడు tips. ఒకటి, clear గా చెప్పండి. ఏం కావాలి, ఎవరి కోసం, ఏ format లో. రెండు, context ఇవ్వండి. మీ project గురించి background చెప్పండి. మూడు, examples ఇవ్వండి. Code రాయి అనడం కంటే, ESP32 తో temperature sensor read చేసి, Wi-Fi ద్వారా పంపే Arduino code రాయి, comments తో, అంటే చాలా better answer వస్తుంది.",
       title="మంచి Prompt కి 3 Tips",
       items=[dict(t="① Clear గా చెప్పండి", cue="ఒకటి, clear"), dict(t="② Context ఇవ్వండి", cue="రెండు, context"), dict(t="③ Examples ఇవ్వండి", cue="మూడు, examples"),
              dict(t="❌  \"Code రాయి\"", cue="Code రాయి అనడం", bad=True),
              dict(t="✅  \"ESP32 తో temperature sensor read చేసి, Wi-Fi ద్వారా పంపే Arduino code రాయి, comments తో\"", cue="ESP32", good=True)]),

  dict(id="claude-mcp", part=3, layout="hub",
       vo="ఇంకో powerful feature, Connectors. దీన్ని MCP అని కూడా అంటారు. దీని ద్వారా Claude మీ Gmail, Google Drive, Canva, GitHub లాంటి tools తో connect అవుతుంది. అంటే Claude కేవలం మాట్లాడదు, మీ కోసం పనులు కూడా చేస్తుంది.",
       title="Connectors (MCP) 🔗",
       items=[dict(t="📧 Gmail", cue="Gmail"), dict(t="📁 Drive", cue="Google Drive"), dict(t="🎨 Canva", cue="Canva"), dict(t="🐙 GitHub", cue="GitHub"),
              dict(t="మాట్లాడటమే కాదు, పనులు కూడా చేస్తుంది", cue="పనులు కూడా", banner=True)]),

  # ---------------- PART 4 : VIDEO EDITING ----------------
  dict(id="edit-secret", part=4, layout="hook",
       vo="Part four. Claude తో videos ఎలా edit చేయాలి? ఇప్పుడు నేను మీకు ఒక secret చెప్తాను. ఈ వీడియోనే మీకు live example.",
       title="🤫 ఒక Secret...",
       items=[dict(t="ఈ వీడియోనే", cue="ఈ వీడియోనే", big=True), dict(t="Live Example!", cue="live example", big=True)]),

  dict(id="edit-pipeline", part=4, layout="pipeline",
       vo="నేను Claude కి ఒక్క message పంపాను. నా photo, topic, reference video. తర్వాత Claude ఏం చేసిందో చూడండి. Step one, Script. Claude తెలుగులో పూర్తి script రాసింది. Step two, Voice. ElevenLabs API కి script పంపి, ఈ voice ని generate చేసింది. Step three, Visuals. HTML తో ప్రతి scene ని design చేసి, animations తయారు చేసింది. Step four, Editing. FFmpeg అనే free tool తో voice, visuals కలిపి final video render చేసింది. Step five, Thumbnail. నా photo తో thumbnail కూడా design చేసింది.",
       title="ఈ వీడియో ఎలా తయారైంది?",
       items=[dict(t="📝", h="Script", s="Claude · తెలుగులో", cue="Step one"), dict(t="🎙️", h="Voice", s="ElevenLabs API", cue="Step two"),
              dict(t="🎨", h="Visuals", s="HTML animations", cue="Step three"), dict(t="🎬", h="Editing", s="FFmpeg render", cue="Step four"),
              dict(t="🖼️", h="Thumbnail", s="నా photo తో", cue="Step five")]),

  dict(id="edit-tasks", part=4, layout="terminal",
       vo="Claude Code తో మీరు ఇంకా చాలా editing పనులు చేయొచ్చు. Silent parts cut చేయడం, subtitles add చేయడం, YouTube Shorts కోసం vertical గా crop చేయడం, background music add చేయడం, video ని compress చేయడం. మీరు చేయాల్సిందల్లా తెలుగులో లేదా English లో ఏం కావాలో చెప్పడమే. ఉదాహరణకు, ఈ వీడియోలో silent parts తీసేసి, Telugu subtitles add చేయి, అని చెప్తే చాలు.",
       title="Claude Code తో Editing",
       items=[dict(t="✂️ Silent parts cut", cue="Silent parts cut"), dict(t="💬 Subtitles add", cue="subtitles add"), dict(t="📱 Shorts కోసం 9:16 crop", cue="Shorts"),
              dict(t="🎵 Background music", cue="background music"), dict(t="📦 Compress", cue="compress"),
              dict(t="> ఈ వీడియోలో silent parts తీసేసి, Telugu subtitles add చేయి", cue="ఉదాహరణకు", term=True),
              dict(t="✔ Done! final.mp4 ready", cue="చెప్తే చాలు", term=True)]),

  dict(id="edit-tools", part=4, layout="cards",
       vo="మీరు start చేయడానికి కావాల్సిన tools ఇవే. Claude, script మరియు code కోసం. ElevenLabs లేదా Sarvam AI, తెలుగు voice కోసం. FFmpeg, video editing కోసం, ఇది పూర్తిగా free. మరియు Canva, thumbnails కోసం. ఈ నాలుగు ఉంటే చాలు, మీ YouTube channel start చేయొచ్చు.",
       title="మీకు కావాల్సిన Tools 🧰",
       items=[dict(t="🤖", h="Claude", s="Script · Code", cue="Claude, script"), dict(t="🎙️", h="ElevenLabs / Sarvam", s="తెలుగు Voice", cue="ElevenLabs లేదా"),
              dict(t="🎬", h="FFmpeg", s="Editing · Free", cue="FFmpeg"), dict(t="🎨", h="Canva", s="Thumbnails", cue="Canva")]),

  dict(id="edit-human", part=4, layout="quote",
       vo="కానీ ఒక విషయం గుర్తుపెట్టుకోండి. AI ఒక tool మాత్రమే. Idea, creativity, final decision మీదే. AI తో fast గా పని చేయొచ్చు, కానీ ఏం చేయాలో చెప్పాల్సింది మీరే.",
       title="AI ఒక tool మాత్రమే",
       items=[dict(t="💡 Idea", cue="Idea"), dict(t="🎨 Creativity", cue="creativity"), dict(t="✅ Final decision", cue="final decision"), dict(t="→ మీదే!", cue="మీదే", banner=True)]),

  # ---------------- RECAP + CTA ----------------
  dict(id="recap", part=5, layout="recap",
       vo="Quick recap. API అంటే software ల మధ్య waiter. Request పంపుతాం, Response వస్తుంది. AI data నుంచి patterns నేర్చుకుంటుంది, LLMs next word predict చేస్తాయి. Claude ని chat, Claude Code, API, మూడు రకాలుగా use చేయొచ్చు. మరియు Claude తో script నుంచి final video వరకు అన్నీ తయారు చేయొచ్చు.",
       title="Quick Recap ⚡",
       items=[dict(t="🔌 API = software ల మధ్య waiter (Request → Response)", cue="API అంటే"), dict(t="🧠 AI = data నుంచి patterns · LLM = next word", cue="AI data"),
              dict(t="🤖 Claude = Chat · Claude Code · API", cue="Claude ని chat"), dict(t="🎬 Script → Voice → Visuals → Final video", cue="script నుంచి")]),

  dict(id="outro", part=0, layout="outro",
       vo="ఈ topics మీద detailed courses మా DevInventor learning platform లో ఉన్నాయి. Link description లో ఉంది. వీడియో నచ్చితే like చేయండి, మీ friends కి share చేయండి, ఇలాంటి మరిన్ని videos కోసం subscribe చేయండి. మీ doubts ని comments లో అడగండి. Next video లో కలుద్దాం. Bye!",
       title="DevInventor Learning",
       items=[dict(t="📚 Full courses → link in description", cue="detailed courses"), dict(t="👍 Like", cue="like చేయండి"), dict(t="↗️ Share", cue="share చేయండి"),
              dict(t="🔔 Subscribe", cue="subscribe"), dict(t="💬 Comments లో doubts అడగండి", cue="doubts")]),
]
