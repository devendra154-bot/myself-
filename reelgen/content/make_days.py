"""Writes content/days.json: the 30-day reel plan (Dec 19, 2026 - Jan 17, 2027).

Scene keys: k = hook | list | steps | vs | myth | prompt | cta
  v   = Tanglish voice line in Telugu script (so Bunty pronounces it right)
  c   = optional on-screen caption; default is v converted to English letters (roman.py)
  **x** = yellow highlight, *x* = accent colour
"""
import json, datetime, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from roman import roman

TAGS = "#AITelugu30 #AITelugu #TeluguTech #LearnAITelugu"
P = [["#ff7a3d", "#6d4bff", "#13c4a3", "#ff8a4c"], ["#ff4fa3", "#3b82f6", "#22d3ee", "#ff6fb5"],
     ["#22c55e", "#7c3aed", "#f59e0b", "#4ade80"], ["#f97316", "#0ea5e9", "#a855f7", "#fb923c"],
     ["#eab308", "#ef4444", "#14b8a6", "#facc15"]]

D = []
def day(title, pillar, why, keyword, caption, tags, scenes, time="19:00"):
    D.append(dict(title=title, pillar=pillar, why=why, keyword=keyword, caption=caption, tags=tags, scenes=scenes, time=time))

# ---------------- WEEK 1 ----------------
day("AI ni 30 days lo nerchukundam — Day 1", "Series launch",
    "Series start: viewers follow to see every part. Ends with a send-to-friend ask (sends drive non-follower reach).",
    "AI30", "30 రోజుల్లో AI నేర్చుకుందాం! 🚀 రోజుకో reel, రోజుకో కొత్త skill. ఈ రోజు నుంచే మొదలు!", "#AIChallenge #30DaysChallenge",
    [dict(k="hook", lines=["30 DAYS", "lo **AI** expert", "avvandi 🚀"], v="30 రోజుల్లో AI expert అవ్వాలా? ఈ series మీ కోసమే!"),
     dict(k="list", title="Ee 30 days lo *nerchukunedi* 👇", items=[dict(e="🧠", t="Smart prompts"), dict(e="🎬", t="AI videos & voice"), dict(e="🤖", t="AI agents"), dict(e="💼", t="Job & side income skills")],
          v="Prompts, AI videos, AI agents, jobs కి కావాల్సిన skills — అన్నీ నేర్చుకుందాం."),
     dict(k="steps", title="Rules simple ✅", items=[dict(t="Roju 1 reel chudandi"), dict(t="Okkati try cheyyandi"), dict(t="Comment lo doubt adagandi")],
          v="రోజూ ఒక reel చూడండి, ఒకటి try చేయండి, doubt ఉంటే comment చేయండి."),
     dict(k="cta", lines=["Mee **study buddy** ki", "send cheyyandi 📩"], button="Comment AI30 💬", v="మీ friend కి ఈ reel పంపండి, AI30 అని comment చేయండి!")])

day("Claude Code desktop setup (ready video)", "Tutorial",
    "Already made with motion graphics and Bunty's voice. Tutorial reels get saved.",
    "CLAUDE", "Terminal లేకుండా Claude Code! 🤯 Desktop app లో 5 steps లో setup. 'CLAUDE' అని comment చేయండి, full guide DM చేస్తాను.", "#ClaudeCode #Claude #AICoding",
    [], time="19:00")

day("5 free AI tools every student needs", "Listicle",
    "Student audience is your biggest group (13-24). Free tools lists get saved and sent to friends.",
    "TOOLS", "Student అయితే ఈ 5 free AI tools తప్పకుండా save చేసుకోండి 📚 exam time లో పనికొస్తాయి!", "#StudentLife #AITools #FreeAITools",
    [dict(k="hook", lines=["Student aa? 📚", "Ee **5 FREE**", "AI tools must!"], v="Student అయితే ఈ ఐదు free AI tools మీకు తప్పకుండా కావాలి!"),
     dict(k="list", title="Free AI tools 👇", items=[dict(e="📒", t="NotebookLM", s="Notes → podcast & quiz"), dict(e="🧑‍🏫", t="Claude", s="Doubts step by step")],
          v="NotebookLM మీ notes ని podcast గా మారుస్తుంది. Claude doubts ని step by step explain చేస్తుంది."),
     dict(k="list", items=[dict(e="🔎", t="Perplexity", s="Answers with sources"), dict(e="📊", t="Gamma", s="PPT in 1 minute"), dict(e="🎨", t="Canva AI", s="Posters & projects")],
          v="Perplexity sources తో answers ఇస్తుంది. Gamma ఒక్క నిమిషంలో PPT. Canva AI తో posters."),
     dict(k="cta", lines=["**Save** cheyyandi 🔖", "Exam time lo use avtundi"], button="Send to your study group 📩", v="Save చేసుకోండి, మీ study group కి పంపండి!")])

day("Myth vs Reality: AI mana jobs teesukuntunda?", "Myth vs reality",
    "AI-and-jobs anxiety is trending among Indian students. Reassuring, useful takes get shared.",
    "JOB", "AI వల్ల jobs పోతాయా? 😨 నిజం ఏంటో చూడండి. భయం కాదు, skill కావాలి!", "#AIJobs #CareerTips #FutureOfWork",
    [dict(k="hook", lines=["AI valla", "mana **JOBS**", "potaya? 😨"], v="AI వల్ల మన jobs పోతాయా? నిజం ఏంటో చూద్దాం."),
     dict(k="myth", myth="AI andari jobs teesukuntundi", real="AI vaadevallu, vaadani vaallani replace chestaru",
          v="AI అందరి jobs తీసుకోదు. కానీ AI వాడేవాళ్ళు, వాడని వాళ్ళని replace చేస్తారు."),
     dict(k="myth", myth="Coding is dead 💀", real="AI tho coding inka *fast* avtundi",
          v="Coding dead కాదు. AI తో coding ఇంకా fast అవుతుంది."),
     dict(k="list", title="Ippudu cheyyalsindi ✅", items=[dict(e="🧠", t="Roju AI tools vaadandi"), dict(e="🛠️", t="Chinna projects cheyyandi"), dict(e="📢", t="Mee work share cheyyandi")],
          v="రోజూ AI tools వాడండి, చిన్న projects చేయండి, మీ work share చేయండి."),
     dict(k="cta", lines=["Bhayapadde friend ki", "**send** cheyyandi 📩"], button="Comment JOB 💬", v="భయపడే మీ friend కి ఈ reel పంపండి!")])

day("3 ChatGPT prompts that save 2 hours", "Prompt reveal",
    "Prompts shown on screen get screenshotted and saved; saves push reach.",
    "PROMPTS", "రోజుకు 2 గంటలు save చేసే 3 prompts ⏳ Save చేసుకోండి, రేపటి నుంచి వాడండి!", "#ChatGPT #PromptEngineering #Productivity",
    [dict(k="hook", lines=["Roju **2 HOURS**", "save 🤯", "3 prompts tho"], v="ఈ మూడు prompts తో రోజుకు రెండు గంటలు save చేయొచ్చు!"),
     dict(k="prompt", title="Prompt 1 · Email ✉️", prompt="Ee email ki polite reply raayi,\n3 lines lo, professional ga.", v="మొదటిది email reply. మూడు lines లో professional reply ready."),
     dict(k="prompt", title="Prompt 2 · Summary 📄", prompt="Ee PDF ni 5 bullet points lo\nsimple English lo summarize cheyyi.", v="రెండోది long PDF ని ఐదు points లో summary."),
     dict(k="prompt", title="Prompt 3 · Day plan 🗓️", prompt="Naa tasks idigo. Priority batti\nroju plan with time slots ivvu.", v="మూడోది మీ tasks తో పూర్తి day plan."),
     dict(k="cta", lines=["**Screenshot** teesukondi 📸", "leka Save cheyyandi"], button="Comment PROMPTS 💬", v="Save చేయండి, PROMPTS అని comment చేయండి!")])

day("Winter AI video trend — 3 steps", "Trend",
    "Winter AI reels are trending this month; riding a live trend gives a reach boost.",
    "WINTER", "ఈ winter AI video trend మీరూ try చేయండి ❄️ 3 steps చాలు!", "#WinterTrend #AIVideo #TrendingReels",
    [dict(k="hook", lines=["Ee **WINTER**", "AI trend", "try chesara? ❄️"], v="ఈ winter AI video trend మీరు try చేశారా?"),
     dict(k="steps", title="3 steps lo ready ✅", items=[dict(t="Mee clear photo select"), dict(t="AI video tool lo winter prompt"), dict(t="Trending audio add chesi post")],
          v="మీ photo తీసుకోండి, AI video tool లో winter prompt ఇవ్వండి, trending audio పెట్టి post చేయండి."),
     dict(k="prompt", title="Prompt idigo ❄️", prompt="Cozy winter night, soft snow,\nwarm blanket, cinematic light,\nslow camera push-in", v="ఈ prompt copy చేసుకోండి."),
     dict(k="cta", lines=["Mee result naaku", "**tag** cheyyandi 🏷️"], button="Comment WINTER 💬", v="Try చేసి నన్ను tag చేయండి!")])

day("Christmas greeting with AI — no camera", "Festival",
    "Festival-day reels get sent to family groups (sends).",
    "XMAS", "Camera లేదు, actor లేదు — AI తో Christmas wishes 🎄 మీ family group కి పంపండి!", "#Christmas #MerryChristmas #AIArt",
    [dict(k="hook", lines=["Camera ledu ❌", "Actor ledu ❌", "Antha **AI** 🎄"], v="Camera లేదు, actor లేదు, అంతా AI తో Christmas wishes!"),
     dict(k="steps", title="Ela cheyyali? 🎅", items=[dict(t="AI image: Christmas card"), dict(t="Photo ni video ga animate"), dict(t="AI voice tho wishes")],
          v="AI తో card image, దాన్ని video గా animate చేసి, AI voice తో wishes add చేయండి."),
     dict(k="cta", lines=["Merry Christmas! 🎄", "Family group ki **send** 📩"], button="Comment XMAS 💬", v="Merry Christmas! మీ family group కి పంపండి!")])

# ---------------- WEEK 2 ----------------
day("Assignments manual ga raasthunnara? 😅", "Relatable",
    "Relatable 'send this to your friend who...' hook is built for DM sends.",
    "STUDY", "ఇంకా assignments manual గా రాస్తున్న friend కి ఈ reel పంపండి 😅 AI study workflow ఇదిగో!", "#StudyHacks #AIForStudents #Assignments",
    [dict(k="hook", lines=["Inka **manual** ga", "assignments", "raasthunnara? 😅"], v="ఇంకా assignments manual గా రాస్తున్నారా?"),
     dict(k="steps", title="Smart workflow 🧠", items=[dict(t="Topic ni AI tho simple ga ardham"), dict(t="Mee words lo notes raayandi"), dict(t="AI tho grammar & structure check")],
          v="AI తో topic అర్థం చేసుకోండి, మీ మాటల్లో రాయండి, AI తో check చేయించండి."),
     dict(k="myth", myth="AI tho copy-paste", real="AI = mee *tutor*, mee brain kaadu", v="Copy paste కాదు. AI మీ tutor, మీ brain కాదు."),
     dict(k="cta", lines=["Ee friend ni", "**tag** cheyyandi 😂"], button="Comment STUDY 💬", v="ఇంకా manual గా రాసే friend ని tag చేయండి!")])

day("ChatGPT vs Claude vs Gemini — edi deniki best?", "Comparison",
    "Comparisons spark comment debates (comments + watch time).",
    "VS", "ChatGPT, Claude, Gemini — ఏది దేనికి best? 🤔 Comment లో మీ favourite చెప్పండి!", "#ChatGPT #Claude #Gemini",
    [dict(k="hook", lines=["ChatGPT vs", "Claude vs", "**Gemini** 🥊"], v="ChatGPT, Claude, Gemini — ఏది దేనికి best?"),
     dict(k="list", items=[dict(e="💬", t="ChatGPT", s="All-rounder, images & voice"), dict(e="🧑‍💻", t="Claude", s="Long docs, writing & coding"), dict(e="🔍", t="Gemini", s="Google apps & search")],
          v="ChatGPT all rounder. Claude long documents, writing, coding కి. Gemini Google apps తో."),
     dict(k="vs", title="Naa pick? 🤔", l=dict(lab="STUDY", t="Claude + NotebookLM"), r=dict(lab="DAILY", t="ChatGPT"), verdict="Best = mee *need* batti",
          v="Study కి Claude, daily పనులకి ChatGPT. Best అంటే మీ need బట్టి."),
     dict(k="cta", lines=["Mee **favourite**", "edi? 👇"], button="Comment cheyyandi 💬", v="మీ favourite ఏది? Comment లో చెప్పండి!")])

day("Students kosam 5 AI side hustles", "Money",
    "Earning ideas get saved and sent; keep it realistic, no income promises.",
    "HUSTLE", "Students కోసం 5 AI side hustle ideas 💸 skill నేర్చుకోండి, చిన్నగా మొదలుపెట్టండి.", "#SideHustle #EarnOnline #AISkills",
    [dict(k="hook", lines=["Pocket money", "kosam **AI** 💸", "5 ideas"], v="Pocket money కోసం AI తో చేయగలిగే ఐదు ideas!"),
     dict(k="list", items=[dict(e="🎬", t="Reels editing"), dict(e="🎨", t="Posters & logos"), dict(e="✍️", t="Captions & scripts"), dict(e="📊", t="PPT making"), dict(e="🌐", t="Simple websites")],
          v="Reels editing, posters, captions, PPT, simple websites — local shops కి చేసి పెట్టొచ్చు."),
     dict(k="myth", myth="Roju 1 lakh easy", real="Skill + patience = *slow but real* income", v="Overnight లక్షలు రావు. Skill, patience తో నిజమైన income వస్తుంది."),
     dict(k="cta", lines=["Mee friend tho kalisi", "**start** cheyyandi 🤝"], button="Comment HUSTLE 💬", v="మీ friend కి పంపండి, ఇద్దరూ కలిసి start చేయండి!")])

day("AI tho resume 60 seconds lo", "Tutorial",
    "Job-seeker utility; a keyword DM gets comments.",
    "RESUME", "60 seconds లో AI తో resume ⏱️ 'RESUME' అని comment చేయండి, prompt DM చేస్తాను!", "#Resume #Jobs #Freshers",
    [dict(k="hook", lines=["Resume ki", "**60 seconds**", "chalu ⏱️"], v="Resume రాయడానికి అరవై seconds చాలు!"),
     dict(k="prompt", title="Ee prompt vaadandi 👇", prompt="Naa details: [paste].\nFresher kosam ATS-friendly\n1-page resume raayi.", v="మీ details paste చేసి ఈ prompt ఇవ్వండి."),
     dict(k="steps", title="Tarvata ✅", items=[dict(t="Numbers & projects add"), dict(t="Job ki match ayye keywords"), dict(t="PDF ga save")],
          v="Projects, numbers add చేయండి, job కి match అయ్యే keywords పెట్టండి, PDF గా save చేయండి."),
     dict(k="cta", lines=["Job vetukutunna friend ki", "**send** 📩"], button="Comment RESUME 💬", v="Job వెతుకుతున్న friend కి పంపండి!")])

day("Prompt formula: R-T-C-F", "Explainer",
    "A memorable framework is highly saveable and positions you as the expert.",
    "FORMULA", "ఈ ఒక్క formula తెలిస్తే AI answers 10x better 🔥 R-T-C-F save చేసుకోండి!", "#PromptEngineering #ChatGPTTips #AITips",
    [dict(k="hook", lines=["AI answers", "**10x better**", "ee formula tho 🔥"], v="ఈ ఒక్క formula తో AI answers పది రెట్లు better అవుతాయి!"),
     dict(k="steps", title="R-T-C-F 🧠", items=[dict(t="Role", s="Nuvvu oka teacher vi"), dict(t="Task", s="Photosynthesis explain cheyyi"), dict(t="Context", s="10th class student ki"), dict(t="Format", s="5 points + 1 example")],
          v="Role, Task, Context, Format. ఎవరిగా, ఏం చేయాలి, ఎవరికి, ఏ format లో."),
     dict(k="vs", l=dict(lab="BEFORE", t="Explain photosynthesis"), r=dict(lab="AFTER", t="Role + Task + Context + Format"), verdict="Result *perfect* ✨",
          v="Simple prompt కాదు, formula prompt ఇస్తే result perfect."),
     dict(k="cta", lines=["**Save** cheyyandi 🔖"], button="Comment FORMULA 💬", v="Save చేసుకోండి, FORMULA అని comment చేయండి!")])

day("2026 lo AI — 5 big changes", "Year recap",
    "Year-end recaps trend on Dec 31.",
    "2026", "2026 లో AI ప్రపంచాన్ని మార్చిన 5 విషయాలు 🔥 మీకు ఏది నచ్చింది?", "#2026Recap #AINews #YearEnd",
    [dict(k="hook", lines=["2026 lo AI", "**5 BIG**", "changes 🔥"], v="2026 లో AI ప్రపంచాన్ని మార్చిన ఐదు పెద్ద changes!"),
     dict(k="list", items=[dict(e="🤖", t="AI agents pani chestunnayi"), dict(e="🎬", t="AI video real la undi"), dict(e="🗣️", t="AI voice Telugu lo kuda")],
          v="AI agents మన పనులు చేస్తున్నాయి, AI videos real లా ఉన్నాయి, AI voice తెలుగులో కూడా."),
     dict(k="list", items=[dict(e="📱", t="Phones lo built-in AI"), dict(e="🧑‍💻", t="Coding ki AI partner")],
          v="Phones లో built in AI, coding కి AI partner."),
     dict(k="cta", lines=["Meeku edi **best**? 👇"], button="Comment 2026 💬", v="మీకు ఏది best? Comment చేయండి!")])

# ---------------- WEEK 3 ----------------
day("2027 lo nerchukovalsina 5 AI skills", "New Year",
    "New Year resolution content gets saved; Jan 1 timing.",
    "2027", "2027 లో ఈ 5 AI skills నేర్చుకుంటే మీ career next level 🚀 Happy New Year!", "#NewYear2027 #AISkills #CareerGrowth",
    [dict(k="hook", lines=["Happy New Year 🎉", "2027 lo ee", "**5 skills** must"], v="Happy New Year! 2027 లో ఈ ఐదు AI skills తప్పకుండా నేర్చుకోండి!"),
     dict(k="steps", items=[dict(t="Prompt writing"), dict(t="AI automation"), dict(t="AI video & voice"), dict(t="No-code apps"), dict(t="AI tho data / Excel")],
          v="Prompt writing, automation, AI video, no code apps, data — ఈ ఐదు."),
     dict(k="cta", lines=["Resolution friend tho", "**share** cheyyandi 🤝"], button="Comment 2027 💬", v="మీ friend తో కలిసి ఈ resolution తీసుకోండి!")])

day("Creators kosam free AI tools", "Listicle",
    "Creator audience overlaps yours; tools list gets saves.",
    "CREATOR", "Reels చేసే వాళ్ళకి free AI tools 🎬 ఈ video కూడా AI తోనే చేశాను!", "#ContentCreator #ReelsTips #AITools",
    [dict(k="hook", lines=["Ee reel kuda", "**AI** tho chesa 🤯", "Tools idigo"], v="ఈ reel కూడా AI తోనే చేశాను! Tools ఇవిగో."),
     dict(k="list", items=[dict(e="🗣️", t="AI voice", s="Telugu voiceover"), dict(e="💬", t="Auto captions"), dict(e="🎵", t="AI music"), dict(e="🖼️", t="AI thumbnails")],
          v="AI voice, auto captions, AI music, AI thumbnails — అన్నీ free గా try చేయొచ్చు."),
     dict(k="cta", lines=["Creator friend ki", "**send** 📩"], button="Comment CREATOR 💬", v="మీ creator friend కి పంపండి!")])

day("AI Agent ante enti? (simple ga)", "Explainer",
    "Simple analogy explainers retain viewers; result-first hook.",
    "AGENT", "AI Agent అంటే ఏంటి? 🤖 Chatbot కి agent కి తేడా simple గా!", "#AIAgent #ArtificialIntelligence #TechTelugu",
    [dict(k="hook", lines=["Chatbot vs", "**AI AGENT** 🤖", "tedaa enti?"], v="Chatbot కి AI agent కి తేడా ఏంటి?"),
     dict(k="vs", l=dict(lab="CHATBOT", t="Answer cheptundi 💬"), r=dict(lab="AGENT", t="Pani chestundi ⚙️"), verdict="Agent = AI + *tools* + action",
          v="Chatbot answer చెప్తుంది. Agent పని చేస్తుంది."),
     dict(k="list", title="Example 👇", items=[dict(e="📧", t="Mail chadivi reply"), dict(e="🗓️", t="Meeting book"), dict(e="📊", t="Report ready")],
          v="Mail చదివి reply, meeting book, report ready — అన్నీ తనే."),
     dict(k="cta", lines=["Part 2 kavala? 👇"], button="Comment AGENT 💬", v="Part 2 కావాలంటే AGENT అని comment చేయండి!")])

day("MCP = AI ki USB port", "Explainer",
    "Remake of your MCP reel with a result-first hook (old one had 78% skip).",
    "MCP", "MCP అంటే ఏంటి? AI కి USB port లాంటిది 🔌 simple గా అర్థం చేసుకోండి!", "#MCP #Claude #AIAgents",
    [dict(k="hook", lines=["Claude naa", "**Instagram** stats", "chadivindi 🤯"], v="Claude నా Instagram stats చదివింది! ఎలా అంటే MCP."),
     dict(k="vs", l=dict(lab="LAPTOP", t="USB port 🔌"), r=dict(lab="AI", t="MCP 🔗"), verdict="Plug chesthe *power* ⚡",
          v="Laptop కి USB port ఎలాగో, AI కి MCP అలా."),
     dict(k="list", title="Connect cheyyochu 👇", items=[dict(e="📧", t="Gmail"), dict(e="📁", t="Drive"), dict(e="📸", t="Instagram")],
          v="Gmail, Drive, Instagram — ఏదైనా connect చేయొచ్చు."),
     dict(k="cta", lines=["Setup video kavala? 👇"], button="Comment MCP 💬", v="Setup video కావాలంటే MCP అని comment చేయండి!")])

day("AI tho mock interview practice", "Tutorial",
    "Freshers/job seekers; very sendable before placement season.",
    "INTERVIEW", "Interview కి ముందు AI తో mock interview practice చేయండి 💼 'INTERVIEW' అని comment చేయండి!", "#InterviewTips #Placements #Freshers",
    [dict(k="hook", lines=["Interview ki", "**bhayama?** 😰", "AI tho practice"], v="Interview అంటే భయమా? AI తో practice చేయండి!"),
     dict(k="prompt", title="Ee prompt 👇", prompt="Nuvvu HR interviewer vi.\nNaaku oka question okkokati adugu,\nnaa answer ki feedback ivvu.", v="ఈ prompt ఇవ్వండి. AI ఒక్కో question అడిగి feedback ఇస్తుంది."),
     dict(k="steps", items=[dict(t="Voice mode lo matladandi"), dict(t="Feedback note cheyyandi"), dict(t="Roju 10 minutes")],
          v="Voice mode లో మాట్లాడండి, feedback note చేయండి, రోజూ పది నిమిషాలు."),
     dict(k="cta", lines=["Placements friend ki", "**send** 📩"], button="Comment INTERVIEW 💬", v="Placements కి ready అవుతున్న friend కి పంపండి!")])

day("ChatGPT lo 5 mistakes", "Mistakes",
    "'Mistakes' format triggers curiosity and comments.",
    "MISTAKES", "ChatGPT వాడేటప్పుడు ఈ 5 mistakes చేయకండి ❌ మీరు ఎన్ని చేస్తున్నారు?", "#ChatGPTTips #AIMistakes #AITips",
    [dict(k="hook", lines=["Ee **5 mistakes**", "chestunnara? ❌"], v="ChatGPT వాడేటప్పుడు ఈ ఐదు mistakes చేస్తున్నారా?"),
     dict(k="list", items=[dict(e="❌", t="One-line prompts"), dict(e="❌", t="Facts check cheyyakapovadam"), dict(e="❌", t="Personal data share")],
          v="ఒక్క line prompts, facts check చేయకపోవడం, personal data share చేయడం."),
     dict(k="list", items=[dict(e="❌", t="Follow-up adagakapovadam"), dict(e="❌", t="Copy-paste submit")],
          v="Follow up అడగకపోవడం, copy paste చేసి submit చేయడం."),
     dict(k="cta", lines=["Meeru enni chestunnaru? 👇"], button="Comment number 💬", v="మీరు ఎన్ని చేస్తున్నారు? Comment లో number చెప్పండి!")])

day("AI tho English speaking practice", "Tutorial",
    "Huge need among Telugu students; very sendable.",
    "ENGLISH", "English మాట్లాడాలంటే భయమా? AI తో రోజూ 10 నిమిషాలు practice 🗣️", "#SpokenEnglish #EnglishPractice #AIForStudents",
    [dict(k="hook", lines=["English", "matladalante", "**bhayama?** 😬"], v="English మాట్లాడాలంటే భయమా? AI మీ practice partner!"),
     dict(k="prompt", title="Ee prompt 👇", prompt="Naatho English lo matladu.\nNaa mistakes ni gently correct chey,\nsimple words vaadu.", v="ఈ prompt ఇచ్చి voice mode లో మాట్లాడండి."),
     dict(k="steps", items=[dict(t="Roju 10 min voice chat"), dict(t="Mistakes list save"), dict(t="Week ki 1 new topic")],
          v="రోజూ పది నిమిషాలు, mistakes save చేయండి, వారానికి ఒక కొత్త topic."),
     dict(k="cta", lines=["English nerchukune friend ki", "**send** 📩"], button="Comment ENGLISH 💬", v="English నేర్చుకునే friend కి పంపండి!")])

# ---------------- WEEK 4 ----------------
day("1K giveaway: 100 AI prompts pack", "Giveaway",
    "Giveaway with follow + comment + tag drives follows right before the finish.",
    "AI30", "1K special giveaway 🎁 100 AI prompts pack! Follow + 'AI30' comment + friend ని tag చేయండి.", "#Giveaway #AIPrompts #1KSpecial",
    [dict(k="hook", lines=["**1K** special", "GIVEAWAY 🎁"], v="వెయ్యి followers special giveaway!"),
     dict(k="list", title="Gift 🎁", items=[dict(e="📘", t="100 AI prompts pack"), dict(e="🎬", t="Reel scripts templates")], v="వంద AI prompts pack, reel script templates."),
     dict(k="steps", title="Ela enter avvali?", items=[dict(t="Follow @devinventor2010"), dict(t="Comment AI30"), dict(t="1 friend ni tag")],
          v="Follow చేయండి, AI30 అని comment చేయండి, ఒక friend ని tag చేయండి."),
     dict(k="cta", lines=["Winners **Day 30** lo 🏆"], button="Comment AI30 💬", v="Winners ని ముప్పయ్యో రోజు announce చేస్తాను!")])

day("Chinna business ki AI — 4 uses", "Business",
    "Shareable to family/shop owners — reaches beyond students.",
    "BUSINESS", "Shop / business ఉన్నవాళ్ళకి AI తో 4 పనులు 🏪 మీ ఇంట్లో business ఉన్నవాళ్ళకి పంపండి!", "#SmallBusiness #AIForBusiness #LocalBusiness",
    [dict(k="hook", lines=["Mee **shop** ki", "AI tho 4 pani 🏪"], v="మీ shop కి AI తో నాలుగు పనులు!"),
     dict(k="list", items=[dict(e="💬", t="WhatsApp replies"), dict(e="🖼️", t="Offer posters"), dict(e="✍️", t="Captions"), dict(e="🧾", t="Bills & stock list")],
          v="WhatsApp replies, offer posters, captions, bills, stock list — అన్నీ AI తో."),
     dict(k="cta", lines=["Business unna family ki", "**send** 📩"], button="Comment BUSINESS 💬", v="Business ఉన్న మీ family కి పంపండి!")])

day("Free AI image tools — evaru best?", "Comparison",
    "Visual comparison holds watch time; debates in comments.",
    "IMAGE", "Free AI image tools లో ఏది best? 🎨 మీ vote comment లో!", "#AIArt #AIImage #ImageGeneration",
    [dict(k="hook", lines=["Free AI", "**image** tools 🎨", "edi best?"], v="Free AI image tools లో ఏది best?"),
     dict(k="list", items=[dict(e="🍌", t="Gemini (Nano Banana)", s="Photo edits"), dict(e="🎨", t="Canva AI", s="Posters"), dict(e="🖌️", t="ChatGPT images", s="Text in images")],
          v="Photo edits కి Gemini, posters కి Canva, images లో text కి ChatGPT."),
     dict(k="cta", lines=["Mee **vote**? 👇"], button="Comment IMAGE 💬", v="మీ vote ఏది? Comment చేయండి!")])

day("Sankranti muggulu AI tho", "Festival",
    "Telugu festival content is your edge — local, emotional, shared in family groups.",
    "MUGGU", "AI తో సంక్రాంతి ముగ్గులు 🌾 ఈ prompt తో మీరూ try చేయండి!", "#Sankranti #Muggulu #Pongal",
    [dict(k="hook", lines=["AI vesina", "**muggulu** 🌾", "chudandi"], v="AI వేసిన ముగ్గులు చూడండి!"),
     dict(k="prompt", title="Prompt 👇", prompt="Traditional Sankranti rangoli,\ncolorful, top view, diya lamps,\nsugarcane and kites", v="ఈ prompt తో మీరూ try చేయండి."),
     dict(k="cta", lines=["Amma ki **send** 📩", "Happy Sankranti 🌾"], button="Comment MUGGU 💬", v="అమ్మకి పంపండి! Happy Sankranti!")])

day("Zero to AI job — 3 month roadmap", "Roadmap",
    "Roadmaps are among the most-saved formats.",
    "ROADMAP", "Zero నుంచి AI job కి 3 నెలల roadmap 🗺️ Save చేసుకోండి!", "#AIJobs #Roadmap #CareerInAI",
    [dict(k="hook", lines=["Zero to", "**AI JOB** 🗺️", "3 months"], v="జీరో నుంచి AI job కి మూడు నెలల roadmap!"),
     dict(k="steps", items=[dict(t="Month 1", s="Prompts + AI tools daily"), dict(t="Month 2", s="Automation + no-code"), dict(t="Month 3", s="3 projects + portfolio")],
          v="మొదటి నెల tools, రెండో నెల automation, మూడో నెల projects, portfolio."),
     dict(k="cta", lines=["**Save** cheyyandi 🔖"], button="Comment ROADMAP 💬", v="Save చేసుకోండి, ROADMAP అని comment చేయండి!")])

day("Bhogi wishes AI style", "Festival",
    "Festival-day send to family groups.",
    "BHOGI", "భోగి శుభాకాంక్షలు 🔥 AI తో personalised wishes video!", "#Bhogi #Sankranti #FestivalWishes",
    [dict(k="hook", lines=["Bhogi wishes", "**AI** style 🔥"], v="భోగి wishes ఈ సారి AI style లో!"),
     dict(k="steps", items=[dict(t="Family photo"), dict(t="AI tho Bhogi mantalu scene"), dict(t="Peru tho wishes")], v="Family photo, AI తో భోగి మంటల scene, పేరుతో wishes."),
     dict(k="cta", lines=["Happy Bhogi! 🔥", "Family group ki **send**"], button="Comment BHOGI 💬", v="Happy Bhogi! Family group కి పంపండి!")])

day("Sankranti special AI wishes", "Festival",
    "Biggest Telugu festival day — highest send potential of the month.",
    "SANKRANTI", "సంక్రాంతి శుభాకాంక్షలు 🪁 ఈ reel మీ family అందరికీ పంపండి!", "#Sankranti #HappySankranti #Gaalipatam",
    [dict(k="hook", lines=["Happy", "**SANKRANTI** 🪁"], v="అందరికీ సంక్రాంతి శుభాకాంక్షలు!"),
     dict(k="list", items=[dict(e="🪁", t="Gaalipatalu"), dict(e="🌾", t="Muggulu"), dict(e="🍬", t="Pindivantalu")], v="గాలిపటాలు, ముగ్గులు, పిండివంటలు — అన్నీ AI తో."),
     dict(k="cta", lines=["Family **andariki**", "send cheyyandi 📩"], button="Comment SANKRANTI 💬", v="మీ family అందరికీ పంపండి!")])

day("Coding nerchukovala? AI era roadmap", "Myth vs reality",
    "Answers a top student worry; myth format earned your best watch time.",
    "CODE", "AI వచ్చాక coding నేర్చుకోవాలా? 🤔 నిజం + roadmap!", "#Coding #LearnToCode #AICoding",
    [dict(k="hook", lines=["AI vachaka", "**coding**", "avasarama? 🤔"], v="AI వచ్చాక coding నేర్చుకోవడం అవసరమా?"),
     dict(k="myth", myth="AI code raastundi, nerchukovakkarledu", real="Basics telisthe AI tho *10x* fast", v="Basics తెలిస్తేనే AI తో పది రెట్లు fast గా పని చేయొచ్చు."),
     dict(k="steps", items=[dict(t="Python basics"), dict(t="AI tho projects"), dict(t="GitHub lo share")], v="Python basics, AI తో projects, GitHub లో share."),
     dict(k="cta", lines=["Coding friend ki **send** 📩"], button="Comment CODE 💬", v="Coding నేర్చుకునే friend కి పంపండి!")])

day("30 days lo best 5 AI tools", "Recap",
    "Recap packs the series into one saveable reel.",
    "TOP5", "30 రోజుల్లో నేను చూపించిన best 5 AI tools 🏆 Save the list!", "#AITools #Top5 #Recap",
    [dict(k="hook", lines=["30 days lo", "**BEST 5**", "AI tools 🏆"], v="ముప్పై రోజుల్లో best ఐదు AI tools!"),
     dict(k="list", items=[dict(e="🥇", t="Claude"), dict(e="🥈", t="NotebookLM"), dict(e="🥉", t="ElevenLabs"), dict(e="🏅", t="Gamma"), dict(e="🏅", t="Canva AI")],
          v="Claude, NotebookLM, ElevenLabs, Gamma, Canva AI."),
     dict(k="cta", lines=["**Save** the list 🔖"], button="Comment TOP5 💬", v="ఈ list save చేసుకోండి!")])

day("30 days results + giveaway winners", "Finale",
    "Transparent results build trust; season 2 tease keeps followers.",
    "SEASON2", "30 days challenge results 📊 Giveaway winners + Season 2 announcement!", "#Results #Growth #Season2",
    [dict(k="hook", lines=["30 DAYS", "**RESULTS** 📊"], v="ముప్పై రోజుల challenge results!"),
     dict(k="list", items=[dict(e="🙏", t="Thank you family!"), dict(e="🏆", t="Giveaway winners — pinned comment"), dict(e="🚀", t="Season 2 coming")],
          v="మీ అందరికీ thank you! Winners pinned comment లో. Season 2 వస్తోంది!"),
     dict(k="cta", lines=["Season 2 kosam", "**follow** 🔔"], button="Comment SEASON2 💬", v="Season 2 కోసం follow చేయండి!")])


# ---------------- WEEK 1 rewritten as teacher-style explainers ----------------
# Flow taken from the reference explainers (@codewithswaroop / @mentiby.official):
# question hook -> "simple ga cheppalante" analogy -> real example -> step by step -> 1-line recap -> CTA
W1 = {
 1: [dict(k="hook", pill="DAY 1 / 30", lines=["AI nerchukovali", "kani **ekkada**", "**start** cheyali? 🤔"], v="AI నేర్చుకోవాలి, కానీ ఎక్కడ start చేయాలో తెలియట్లేదా?"),
     dict(k="explain", a="AI tool", b="Super fast *assistant* 🧑‍💻", ex="Meeru clear ga cheppithe, adi chesi pedutundi", v="Simple గా చెప్పాలంటే, AI అంటే మీ super fast assistant. మీరు clear గా చెప్తే, అది పని చేసి పెడుతుంది."),
     dict(k="list", title="30 days lo *nerchukunedi* 👇", items=[dict(e="🧠", t="Prompts — ela adagali"), dict(e="🎬", t="AI videos & voice"), dict(e="🤖", t="AI agents"), dict(e="💼", t="Job & income skills")],
          v="ఈ 30 days లో prompts, AI videos, AI agents, jobs కి కావాల్సిన skills, step by step నేర్చుకుందాం."),
     dict(k="steps", title="Mee *homework* ✅", items=[dict(t="Roju 1 reel chudandi"), dict(t="Same day try cheyyandi"), dict(t="Doubt? Comment cheyyandi")],
          v="రోజూ ఒక reel చూడండి, అదే రోజు try చేయండి, doubt ఉంటే comment చేయండి."),
     dict(k="cta", lines=["Mee **study buddy** ki", "send cheyyandi 📩"], button="Comment AI30 💬", v="మీ study buddy కి పంపండి, AI30 అని comment చేయండి!")],
 3: [dict(k="hook", lines=["Student aa? 📚", "Ee **5 FREE**", "AI tools chalu"], v="Student అయితే, ఈ ఐదు free AI tools చాలు. ఒక్కొక్కటి simple గా చెప్తా."),
     dict(k="explain", a="NotebookLM", b="Mee notes ki *personal tutor* 📒", ex="PDF upload → podcast + quiz ready", v="NotebookLM అంటే మీ notes కి personal tutor. PDF upload చేస్తే podcast, quiz రెడీ."),
     dict(k="list", items=[dict(e="🧑‍🏫", t="Claude", s="Doubt ni step by step explain"), dict(e="🔎", t="Perplexity", s="Sources tho answers")],
          v="Claude మీ doubt ని step by step explain చేస్తుంది. Perplexity sources తో answer ఇస్తుంది."),
     dict(k="list", items=[dict(e="📊", t="Gamma", s="Topic ivvandi → PPT ready"), dict(e="🎨", t="Canva AI", s="Posters & project charts")],
          v="Gamma లో topic ఇస్తే PPT రెడీ. Canva AI తో posters, project charts."),
     dict(k="cta", lines=["**Save** cheyyandi 🔖", "Exam time lo use"], button="Send to study group 📩", v="Save చేసుకోండి, మీ study group కి పంపండి!")],
 4: [dict(k="hook", lines=["AI valla", "mana **JOBS**", "potaya? 😨"], v="AI వల్ల మన jobs పోతాయా? ఒక్క example తో simple గా explain చేస్తా."),
     dict(k="explain", al="APPATLO", a="Calculator vachindi", bl="EMAINDI?", b="Accountants *fast* ayyaru", ex="AI kuda ante — tool, replacement kaadu", v="Calculator వచ్చినప్పుడు accountants పోలేదు, ఇంకా fast అయ్యారు. AI కూడా అంతే, tool మాత్రమే."),
     dict(k="myth", myth="AI andari jobs teesukuntundi", real="AI vaadevallu, vaadani vaallani replace chestaru", v="AI jobs తీసుకోదు. కానీ AI వాడేవాళ్ళు, వాడని వాళ్ళని replace చేస్తారు."),
     dict(k="steps", title="Ippudu cheyyalsindi ✅", items=[dict(t="Mee field lo 1 AI tool"), dict(t="Daily 20 min practice"), dict(t="Chinna project share")],
          v="మీ field లో ఒక AI tool తీసుకోండి, రోజూ ఇరవై నిమిషాలు practice చేయండి, చిన్న project share చేయండి."),
     dict(k="cta", lines=["Bhayapadde friend ki", "**send** cheyyandi 📩"], button="Comment JOB 💬", v="భయపడే మీ friend కి ఈ reel పంపండి!")],
 5: [dict(k="hook", lines=["Same ChatGPT", "kani **answers**", "worst aa? 😤"], v="అందరూ ChatGPT వాడుతున్నారు, కానీ మీకు answers worst గా వస్తున్నాయా? Problem prompt లో ఉంది."),
     dict(k="explain", a="Prompt", b="Chef ki *order* 👨‍🍳", ex="'Food ivvu' kaadu — 'spicy biryani, 2 plates'", v="Prompt అంటే chef కి order ఇచ్చినట్టు. Food ఇవ్వు అంటే ఏదో వస్తుంది, spicy biryani two plates అంటే correct గా వస్తుంది."),
     dict(k="prompt", title="Prompt 1 · Email ✉️", prompt="Ee email ki polite reply raayi,\n3 lines lo, professional ga.", v="మొదటిది email reply. మూడు lines లో professional reply."),
     dict(k="prompt", title="Prompt 2 · Summary 📄", prompt="Ee PDF ni 5 bullet points lo\nsimple English lo summarize cheyyi.", v="రెండోది PDF ని ఐదు points లో summary."),
     dict(k="prompt", title="Prompt 3 · Day plan 🗓️", prompt="Naa tasks idigo. Priority batti\nroju plan with time slots ivvu.", v="మూడోది మీ tasks తో పూర్తి day plan."),
     dict(k="cta", lines=["**Screenshot** teesukondi 📸"], button="Comment PROMPTS 💬", v="Screenshot తీసుకోండి, PROMPTS అని comment చేయండి!")],
 6: [dict(k="hook", lines=["Ee **WINTER**", "AI video", "ela chesaru? ❄️"], v="ఈ winter AI videos ఎలా చేస్తున్నారు? Step by step చూపిస్తా."),
     dict(k="explain", a="AI video tool", b="Photo ki *life* ivvadam 🎞️", ex="Mee photo + prompt = moving video", v="AI video tool అంటే మీ photo కి life ఇవ్వడం. Photo, prompt ఇస్తే moving video."),
     dict(k="steps", title="3 steps ✅", items=[dict(t="Clear front photo"), dict(t="Winter prompt paste"), dict(t="Trending audio tho post")],
          v="Clear photo తీసుకోండి, winter prompt paste చేయండి, trending audio తో post చేయండి."),
     dict(k="prompt", title="Prompt idigo ❄️", prompt="Cozy winter night, soft snow,\nwarm blanket, cinematic light,\nslow camera push-in", v="ఈ prompt copy చేసుకోండి."),
     dict(k="cta", lines=["Mee result naaku", "**tag** cheyyandi 🏷️"], button="Comment WINTER 💬", v="Try చేసి నన్ను tag చేయండి!")],
 7: [dict(k="hook", lines=["Camera ledu ❌", "Actor ledu ❌", "Antha **AI** 🎄"], v="Camera లేదు, actor లేదు. AI తో Christmas wishes ఎలా చేయాలో చెప్తా."),
     dict(k="explain", a="3 AI tools", b="Mini *film studio* 🎬", ex="Image + animation + voice = wishes video", v="మూడు AI tools అంటే మీ mini film studio. Image, animation, voice కలిపితే wishes video."),
     dict(k="steps", title="Ela cheyyali? 🎅", items=[dict(t="AI image: Christmas card"), dict(t="Image ni video ga animate"), dict(t="AI voice tho wishes")],
          v="AI తో card image చేయండి, దాన్ని video గా animate చేయండి, AI voice తో wishes add చేయండి."),
     dict(k="cta", lines=["Merry Christmas! 🎄", "Family group ki **send** 📩"], button="Comment XMAS 💬", v="Merry Christmas! మీ family group కి పంపండి!")],
}
for n, sc in W1.items():
    D[n - 1]["scenes"] = sc

# one editing style per week (week 4 + last 2 days share the cinema look)
STYLES = ["board", "neon", "pop", "cinema", "cinema"]
STYLE_NAMES = {"board": "Teacher board (explainer)", "neon": "Dark tech neon", "pop": "Colour pop", "cinema": "Cinematic trailer"}

assert len(D) == 30, len(D)
start = datetime.date(2026, 12, 19)
out = []
for i, d in enumerate(D):
    n = i + 1
    style = STYLES[i // 7]
    d.update(day=n, date=(start + datetime.timedelta(days=i)).isoformat(), palette=P[i % len(P)], badge=f"DAY {n}/30",
             style=style, styleName=STYLE_NAMES[style], caption=roman(d['caption']),
             postCaption=f"{roman(d['caption'])}\n\n💬 '{d['keyword']}' ani comment cheyyandi\n🔔 Follow @devinventor2010 — roju Telugu lo AI\n\n{TAGS} {d['tags']}")
    out.append(d)
json.dump(out, open(os.path.join(os.path.dirname(__file__), "days.json"), "w"), ensure_ascii=False, indent=1)
print(len(out), out[-1]["date"])
