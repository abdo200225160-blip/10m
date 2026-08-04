const { Client } = require('discord.js-selfbot-v13');
const { joinVoiceChannel, VoiceConnectionStatus, entersState } = require('@discordjs/voice');

const client = new Client();

const TOKEN = process.env.token;
const CHANNEL_ID = process.env.channel;
const GUILD_ID = process.env.guild;

let voiceConnection = null;

async function joinVoice() {
  try {
    const channel = await client.channels.fetch(CHANNEL_ID);
    if (!channel) {
      console.log("ما لقيت الروم");
      return;
    }

    // نمسح أي اتصال قديم
    if (voiceConnection) {
      try { voiceConnection.destroy(); } catch {}
      voiceConnection = null;
    }

    voiceConnection = joinVoiceChannel({
      channelId: channel.id,
      guildId: GUILD_ID,
      selfMute: false,
      selfDeaf: false,
      adapterCreator: channel.guild.voiceAdapterCreator
    });

    await entersState(voiceConnection, VoiceConnectionStatus.Ready, 15_000);
    console.log(`[${new Date().toLocaleTimeString()}] دخل الروم الصوتي`);

  } catch (error) {
    console.log("خطأ في الدخول:", error.message);
    voiceConnection = null;
  }
}

async function leaveVoice() {
  if (voiceConnection) {
    try {
      voiceConnection.destroy();
      console.log(`[${new Date().toLocaleTimeString()}] طلع من الروم`);
    } catch {}
    voiceConnection = null;
  }
}

async function cycle() {
  while (true) {
    // يدخل
    await joinVoice();

    // يجلس 10 دقائق
    await new Promise(resolve => setTimeout(resolve, 10 * 60 * 1000));

    // يطلع
    await leaveVoice();

    // يستنى ساعتين
    console.log(`[${new Date().toLocaleTimeString()}] بينتظر ساعتين...`);
    await new Promise(resolve => setTimeout(resolve, 2 * 60 * 60 * 1000));
  }
}

client.on('ready', () => {
  console.log(`${client.user.username} جاهز`);
  cycle();
});

client.login(TOKEN);
