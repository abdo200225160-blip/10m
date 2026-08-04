const { Client } = require('discord.js-selfbot-v13');
const { joinVoiceChannel, VoiceConnectionStatus, entersState } = require('@discordjs/voice');
const express = require("express");

const client = new Client();
const app = express();

app.listen(process.env.PORT || 2000, () => {
  console.log('Server is running');
});

app.get('/', (req, res) => {
  res.send(`<center><h1>Voice Cycle Running</h1></center>`);
});

let voiceConnection = null;
let isJoining = false;

async function joinVoice() {
  if (isJoining) return false;
  isJoining = true;

  try {
    const channel = await client.channels.fetch(process.env.channel);
    if (!channel) {
      console.log("ما لقيت الروم");
      isJoining = false;
      return false;
    }

    // تنظيف أي اتصال قديم
    if (voiceConnection) {
      try { voiceConnection.destroy(); } catch {}
      voiceConnection = null;
    }

    voiceConnection = joinVoiceChannel({
      channelId: channel.id,
      guildId: process.env.guild,
      selfMute: false,
      selfDeaf: true, // أحياناً يساعد على رندر
      adapterCreator: channel.guild.voiceAdapterCreator
    });

    await entersState(voiceConnection, VoiceConnectionStatus.Ready, 30_000);
    console.log(`[${new Date().toLocaleTimeString()}] دخل الروم بنجاح`);
    isJoining = false;
    return true;

  } catch (error) {
    console.log('خطأ في الدخول:', error.message);
    if (voiceConnection) {
      try { voiceConnection.destroy(); } catch {}
      voiceConnection = null;
    }
    isJoining = false;
    return false;
  }
}

async function leaveVoice() {
  try {
    if (voiceConnection) {
      try { voiceConnection.destroy(); } catch {}
      voiceConnection = null;
    }

    const guild = client.guilds.cache.get(process.env.guild);
    if (guild) {
      try {
        const me = guild.members.me || await guild.members.fetch(client.user.id);
        if (me?.voice?.channel) {
          await me.voice.setChannel(null);
          console.log(`[${new Date().toLocaleTimeString()}] طلع من الروم بنجاح`);
          return;
        }
      } catch (e) {}
    }

    console.log(`[${new Date().toLocaleTimeString()}] حاول يطلع`);
  } catch (err) {
    console.log('خطأ في الطلوع:', err.message);
  }
}

async function cycle() {
  while (true) {
    let joined = false;
    let attempts = 0;

    // يحاول يدخل إلى 5 مرات
    while (!joined && attempts < 5) {
      attempts++;
      console.log(`محاولة الدخول رقم ${attempts}...`);
      joined = await joinVoice();
      if (!joined) {
        await new Promise(resolve => setTimeout(resolve, 15 * 1000)); // يستنى 15 ثانية بين المحاولات
      }
    }

    if (joined) {
      console.log(`[${new Date().toLocaleTimeString()}] جالس 10 دقائق...`);
      await new Promise(resolve => setTimeout(resolve, 10 * 60 * 1000));
      
      // يطلع
      await leaveVoice();
    } else {
      console.log("فشل الدخول بعد عدة محاولات، بحاول بعد دقيقتين...");
      await new Promise(resolve => setTimeout(resolve, 2 * 60 * 1000));
      continue;
    }

    // يستنى ساعتين
    console.log(`[${new Date().toLocaleTimeString()}] بينتظر ساعتين...`);
    await new Promise(resolve => setTimeout(resolve, 2 * 60 * 60 * 1000));
  }
}

client.on('ready', () => {
  console.log(`${client.user.username} is ready!`);
  cycle();
});

client.login(process.env.token);
