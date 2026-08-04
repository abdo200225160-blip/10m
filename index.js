const { Client } = require('discord.js-selfbot-v13');
const { joinVoiceChannel, getVoiceConnection } = require('@discordjs/voice');
const express = require('express');

// --- 1. خادم Web لبيئة Render ---
const app = express();
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
    res.send('Selfbot Voice Manager is online!');
});

app.listen(PORT, () => {
    console.log(`[Web] Server listening on port ${PORT}`);
});

// --- 2. إعداد السيلف بوت ---
const client = new Client({
    checkUpdate: false
});

// معالجة ونظافة التوكن من أي مسافات زائدة أو علامات تنصيص متسربة
const RAW_TOKEN = process.env.DISCORD_TOKEN || 'ضع_التوكن_هنا_إذا_لم_تستخدم_Environment_Variables';
const TOKEN = RAW_TOKEN.trim().replace(/^["']|["']$/g, '');

const GUILD_ID = (process.env.GUILD_ID || 'ضع_آيدي_السيرفر_هنا').trim();
const VOICE_CHANNEL_ID = (process.env.VOICE_CHANNEL_ID || 'ضع_آيدي_القناة_الصوتية_هنا').trim();

// المدد الزمنية
const STAY_DURATION = 10 * 60 * 1000; // 10 دقائق
const WAIT_DURATION = 2 * 60 * 60 * 1000; // ساعتان (120 دقيقة)

function startVoiceCycle() {
    console.log(`[${new Date().toLocaleTimeString()}] جاري الدخول للقناة الصوتية...`);

    const guild = client.guilds.cache.get(GUILD_ID);
    if (!guild) {
        console.error(`❌ لم يتم العثور على السيرفر ID: ${GUILD_ID}`);
        return;
    }

    try {
        joinVoiceChannel({
            channelId: VOICE_CHANNEL_ID,
            guildId: GUILD_ID,
            adapterCreator: guild.voiceAdapterCreator,
            selfDeaf: true,
            selfMute: true
        });

        console.log(`[${new Date().toLocaleTimeString()}] ✅ تم الانضمام بنجاح! سيمكث 10 دقائق.`);

        // الخروج بعد 10 دقائق
        setTimeout(() => {
            const currentConnection = getVoiceConnection(GUILD_ID);
            if (currentConnection) {
                currentConnection.destroy();
                console.log(`[${new Date().toLocaleTimeString()}] 🚪 تم الخروج. بدء فترة الانتظار (ساعتان)...`);
            }

            // إعادة الدخول بعد ساعتين من لحظة الخروج
            setTimeout(() => {
                startVoiceCycle();
            }, WAIT_DURATION);

        }, STAY_DURATION);

    } catch (error) {
        console.error('❌ حدث خطأ أثناء الاتصال بالروم الصوتية:', error.message);
        // إعادة المحاولة بعد 5 دقائق في حال الفشل
        setTimeout(startVoiceCycle, 5 * 60 * 1000);
    }
}

client.on('ready', () => {
    console.log(`[Selfbot] ✅ تم تسجيل الدخول بنجاح باسم: ${client.user.tag}`);
    startVoiceCycle();
});

// تسجيل الدخول مع التقاط خطأ التوكن
client.login(TOKEN).catch(err => {
    console.error('❌ فشل تسجيل الدخول! السبب:', err.message);
    console.error('💡 تأكد من التالي:');
    console.error('1. التوكن المستخرج هو توكن حساب شخصي (User Token) وليس توكن بوت رسمي.');
    console.error('2. لم تقم بتسجيل الخروج من الحساب في المتصفح بعد استخراج التوكن.');
});
