# DWG Telegram Leads — नए पेज का सेटअप

**बिल्कुल नया चैनल, bot और वेबसाइट बनानी है?** [नए प्रोजेक्ट का जनरेटर और हिंदी गाइड](starter/START-HERE-HI.md) इस्तेमाल करें।

6 दिसंबर 2026 को इस्तेमाल किए गए संस्करण का कोड इसी ब्रांच में है। मूल commit `ffc3a7de693d64616469f343d98261ab12b1b2e3` है। हर नए लॉन्च के लिए इसी संस्करण से अलग प्रोजेक्ट बनाएँ। चालू DWG प्रोजेक्ट में दूसरे ब्रांड की सेटिंग डालने से मौजूदा ऐड भी प्रभावित हो सकते हैं।

## अगली चैट में यह भेजें

“DWG Telegram Leads v1 से नया सेटअप बनाओ।”
- पेज/ब्रांड का नाम, लोगो, पेज की भाषा और चैनल में मिलने वाली चीज़
- Telegram चैनल, नया डोमेन या पसंद का Vercel नाम
- Meta ऐड अकाउंट, Facebook पेज, ज़रूरत हो तो Instagram प्रोफ़ाइल और dataset/pixel
- इस्तेमाल करने वाला वीडियो या पुराना ऐड, ऑडियंस और देश
- कुल बजट, समाप्ति तारीख और लक्ष्य लागत प्रति अलग जॉइन रिक्वेस्ट

नाम से जुड़े संसाधन खोजें। जहाँ एक से अधिक मेल हों, सही ID की पुष्टि करें। Bot token, Meta access token और Redis credentials प्रोजेक्ट की सुरक्षित सेटिंग में रखें।

## सिस्टम कैसे काम करता है

| हिस्सा | व्यवहार |
|---|---|
| लैंडिंग पेज | दोनों Join विकल्प एक ही चैनल तक ले जाते हैं। केवल स्पष्ट अनुमति देने पर Meta Pixel शुरू होता है। |
| अनुमति वाला Join | `api/invite.js` अस्थायी invite बनाता है और Redis में visit तथा dataset से जोड़ता है। |
| सामान्य बिना ट्रैकिंग वाला Join | पेज का स्थिर Telegram लिंक खुलता है। |
| अलग कैंपेन टेस्ट | ऐड URL में test ID होती है। बिना ट्रैकिंग वाला बटन `api/test-invite.js` का साझा approval invite खोलता है। इस रास्ते की request Meta को नहीं भेजी जाती। |
| Telegram webhook | `api/telegram.js` चैनल और webhook secret जाँचता है। मेल खाने वाली सहमति प्राप्त request से Lead और बाद की membership से TelegramJoined भेज सकता है। |
| गिनती | `api/join-click.js` बटन क्लिक गिनता है। `lib/telegram-test.js` दोनों रास्तों में एक Telegram खाते की पहली test request गिनता है। `api/report.js` सुरक्षित रिपोर्ट देता है। क्लिक, जॉइन रिक्वेस्ट, सदस्यता और Meta में attributed Lead अलग माप हैं। |

## नई इंस्टॉलेशन की सूची

1. नई ब्रांच/रेपो और Vercel प्रोजेक्ट बनाएँ। पेज का लोगो, नाम, टेक्स्ट, footer, जोखिम सूचना और स्थिर invite बदलें। पुराने ब्रांड के लोगो या चैनल लिंक की खोज करें।
2. `SITE_URL`, `META_PIXEL_ID`, `META_ACCESS_TOKEN`, `TELEGRAM_CHAT_ID`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `TRACKING_SECRET` और `DWG_REPORT_TOKEN` कॉन्फ़िगर करें। Redis के लिए `UPSTASH_REDIS_REST_URL` और `UPSTASH_REDIS_REST_TOKEN` या कोड में समर्थित KV जोड़ी रखें। हर नए प्रोजेक्ट को अलग Redis database दें। सिर्फ ऐड अकाउंट बदलने पर जाँचें कि नए अकाउंट को इच्छित dataset और Page का access है।
3. अलग चालू प्रोजेक्ट के लिए नया bot जोड़ें। Bot को चैनल में invite और join requests संभालने की अनुमति दें। उसका webhook नए डोमेन के `/api/telegram` पर सही secret और `chat_join_request`, `chat_member` updates के साथ सेट करें। एक ही bot का webhook बदलने से उसकी पुरानी साइट पर updates रुक जाते हैं।
4. पुराने टेस्ट की पहचान खोजकर एक साथ अपडेट करें: `dec500`, `DWG-500-shared`, `dwg:dec500`, `test500Lifetime`, और पुराने dataset का `originalPixel` fallback। पेज, invite, webhook और रिपोर्ट में IDs आपस में मिलाएँ। ये सभी मान अभी एक settings फ़ाइल से नहीं बदलते। एक ही प्रोजेक्ट में एक साथ दूसरा टेस्ट चलाने के लिए अलग test ID, Redis keys और report bucket चाहिए।
5. नए विज्ञापन का destination नए डोमेन और सही `dwg_test` मान पर सेट करें। Pixel event Lead चुनें। वीडियो इस्तेमाल करने का access, पेज की पहचान और देश/कैटेगरी के लिए Meta की आवश्यक सेटिंग सत्यापित करें। खर्च की सीमा के लिए lifetime budget और खत्म होने का समय तय करें। अभियान पहले Paused तैयार करें।
6. प्रकाशित पेज पर दोनों Join रास्ते, सही चैनल, HTTPS, Redis सेव/मैच और protected report जाँचें। Webhook retry या वही व्यक्ति दोनों विकल्प इस्तेमाल करे तो test total एक ही बढ़ना चाहिए। बिना अनुमति वाली request से Meta event न जाए। वास्तविक जाँच की request को शुरुआती गिनती में दर्ज कर लें। Test Events code इस्तेमाल हुआ हो तो लाइव लॉन्च से पहले जाँचें।
7. मंज़ूरी के बाद campaign, ad set और ad सक्रिय करें। एक ही अवधि का खर्च ÷ टेस्ट की अलग वास्तविक requests = प्रति request लागत। साझा/फॉरवर्ड किए invite से आने वाली requests भी test total में आ सकती हैं। शून्य requests पर लागत अज्ञात दिखाएँ।

पुराने प्रोजेक्ट में ₹500 में 13 requests का लक्ष्य ₹38.46 प्रति request था। नए सेटअप के लिए उपयोगकर्ता का नया बजट, तारीख और लक्ष्य लें।