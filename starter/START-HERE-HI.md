# शून्य से नया Telegram सेटअप

यह गाइड नए चैनल + नए bot + नए लैंडिंग पेज के लिए है। पुरानी साइट की सेटिंग बदलने की ज़रूरत नहीं है।

1. मालिक Telegram ऐप में नया चैनल बनाए और नाम, फोटो व विवरण लगाए। चैनल की Invite Links सेटिंग से नया approval-required invite बनाए। @BotFather में /newbot से अलग bot बनाए और चैनल में administrator बनाकर Invite Users की अनुमति दे। निजी bot token को hosting secrets में रखें।
2. नीचे के फ़ॉर्म में सार्वजनिक विवरण भरें। ChatGPT इस टेम्पलेट का checkout लेकर starter/example.json की कॉपी में विवरण भरे और `python3 starter/new-project.py new-brand.json ../new-site` चलाए। आउटपुट फ़ोल्डर नया होना चाहिए। इसमें वेबसाइट, API, webhook setup, खाली .env.example और यह गाइड मिलेंगे। Python standard library पर्याप्त है। तैयार पेज की बटन/गोपनीयता की भाषा मूल रूप से English है। दूसरी भाषा चाहें तो प्रकाशन से पहले अनुवाद करें।
3. आउटपुट फ़ोल्डर को अलग GitHub repo और Vercel प्रोजेक्ट में रखें। अलग Redis database बनाएँ। .env.example में सूचीबद्ध नामों से production secrets सेट करें। SITE_URL नए HTTPS पेज का origin और TELEGRAM_CHAT_ID नए चैनल का numeric ID है। नया webhook secret, tracking secret और report token बनाएँ। Pixel ID और access token इच्छित Meta dataset के रखें। पुराने प्रोजेक्ट के secrets कॉपी न करें।
4. नए पेज को deploy करें। उसी production configuration को सुरक्षित रूप से उपलब्ध कराकर आउटपुट फ़ोल्डर में Node 22+ से `npm run webhook` चलाएँ। यह bot की channel permission और webhook का पता जाँचता है। पहले से किसी दूसरी साइट पर लगे webhook को बदलने पर यह रुक जाता है।
5. फ़ोन पर सामान्य पेज और `/?campaign=PROJECT-SLUG` दोनों खोलें। ऐड के लिए दूसरा URL लें। दोनों Join विकल्पों का सही चैनल जाँचें। टेस्ट request भेजकर अनुमति वाले रास्ते में Meta Lead और बिना tracking वाले रास्ते में केवल टेस्ट की गिनती जाँचें। सुरक्षित /api/report में campaignLifetime.total देखें। लॉन्च से पहले की टेस्ट गिनती नोट करें। लागत = इसी अभियान का खर्च ÷ लॉन्च के बाद की अलग requests।
6. आवश्यकता हो तो अलग Meta campaign को Paused बनाएँ। Page, वीडियो, देश, लागू financial-ad declaration, dataset, Lead event, कुल बजट और end time जाँचकर मंज़ूरी पर चालू करें।

## अगली बार का फ़ॉर्म

ब्रांड और चैनल का नाम • लोगो • चैनल में मिलने वाली चीज़ • भाषा • नया डोमेन (या Vercel नाम) • नया चैनल invite और bot username • अगर ऐड चाहिए तो Meta Page / ad account / dataset, वीडियो, देश, कुल बजट, तारीख और लक्ष्य लागत। Bot token या पासवर्ड चैट में देने की आवश्यकता नहीं है।

[Telegram BotFather](https://t.me/BotFather) · [Telegram Bot API](https://core.telegram.org/bots/api)
