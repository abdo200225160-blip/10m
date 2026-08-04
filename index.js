const { Client } = require('discord.js-selfbot-v13');
const { joinVoiceChannel, getVoiceConnection } = require('@discordjs/voice');
const express = require('express');

// --- 1. إعداد سيرفر Web لإبقاء الخدمة نشطة على Render ---
const app = express();
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
    res.send('Selfbot Voice Manager is running 24/7!');
});

app.listen(PORT, () => {
    console.log(`[HTTP] Web server running on port ${PORT}`);
});

// --- 2. إعدادات السيلف بوت ---
const client = new Client({
    checkUpdate: false // لإيقاف إشعارات التحديث في الكونسول
});

// يفضل وضع هذه البيانات في متغيرات البيئة (Environment Variables) في Render
const TOKEN = process.env.DISCORD_TOKEN || 'ضع_توكن_الحساب_الشخصي_هنا';
const GUILD_ID = process.env.GUILD_ID || 'ضع_آيدي_السيرفر_هنا';
const VOICE_CHANNEL_ID = process.env.VOICE_CHANNEL_ID || 'ضع_آيدي_القناة_الصوتية_هنا';

// المدد الزمنية بالملي ثانية
const STAY_DURATION = 10 * 60 * 1000; // 10 دقائق للبقاء في القناة
const WAIT_DURATION = 2 * 60 * 60 * 1000; // ساعتان (120 دقيقة) انتظار بعد الخروج

function startVoiceCycle() {
    console.log(`[${new Date().toLocaleTimeString()}] جاري الاتصال بالقناة الصوتية...`);

    const guild = client.guilds.cache.get(GUILD_ID);
    if (!guild) {
        console.error('خطأ: لم يتم العثور على السيرفر! تحقق من صحة GUILD_ID');
        return;
    }

    try {
        const connection = joinVoiceChannel({
            channelId: VOICE_CHANNEL_ID,
            guildId: GUILD_ID,
            adapterCreator: guild.voiceAdapterCreator,
            selfDeaf: true, // كتم الصوت للحساب
            selfMute: true
        });

        console.log(`[${new Date().toLocaleTimeString()}] تم الدخول بنجاح! سيبقى الحساب لمدة 10 دقائق.`);

        // 1. الخروج بعد 10 دقائق من الدخول
        setTimeout(() => {
            const currentConnection = getVoiceConnection(GUILD_ID);
            if (currentConnection) {
                currentConnection.destroy();
                console.log(`[${new Date().toLocaleTimeString()}] تم الخروج من القناة الصوتية. تبدأ الآن فترة الانتظار (ساعتان)...`);
            }

            // 2. الانتظار ساعتين كاملتين من لحظة الخروج قبل الدخول مجدداً
            setTimeout(() => {
                startVoiceCycle();
            }, WAIT_DURATION);

        }, STAY_DURATION);

    } catch (error) {
        console.error('حدث خطأ أثناء الاتصال بالقناة الصوتية:', error);
        // إعادة المحاولة بعد 5 دقائق في حال حدوث خطأ مفاجئ
        setTimeout(startVoiceCycle, 5 * 60 * 1000);
    }
}

client.on('ready', () => {
    console.log(`[Selfbot] تم تسجيل الدخول بنجاح بحساب: ${client.user.tag}`);
    // بدء الدورة الأولى فور إقلاع البوت
    startVoiceCycle();
});

client.login(TOKEN);
