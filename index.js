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

    if (voiceConnection) {
      try { voiceConnection.destroy(); } catch {}
      voiceConnection = null;
    }

    voiceConnection = joinVoiceChannel({
      channelId: channel.id,
      guildId: process.env.guild,
      selfMute: false,
      selfDeaf: false,
      adapterCreator: channel.guild.voiceAdapterCreator
    });

    await entersState(voiceConnection, VoiceConnectionStatus.Ready, 20_000);
    console.log(`[${new Date().toLocaleTimeString()}] دخل الروم بنجاح`);
    isJoining = false;
    return true;

  } catch (error) {
    console.log('خطأ في الدخول:', error.message);
    voiceConnection = null;
    isJoining = false;
    return false;
  }
}

async function leaveVoice() {
  try {
    if (voiceConnection) {
      voiceConnection.destroy();
      voiceConnection = null;
    }

    const guild = client.guilds.cache.get(process.env.guild);
    if (guild) {
      const me = guild.members.me || await guild.members.fetch(client.user.id);
      if (me?.voice?.channel) {
        await me.voice.setChannel(null);
        console.log(`[${new Date().toLocaleTimeString()}] طلع من الروم بنجاح`);
        return;
      }
    }

    console.log(`[${new Date().toLocaleTimeString()}] حاول يطلع`);
  } catch (err) {
    console.log('خطأ في الطلوع:', err.message);
  }
}

async function cycle() {
  while (true) {
    const joined = await joinVoice();

    if (joined) {
      console.log(`[${new Date().toLocaleTimeString()}] جالس 10 دقائق...`);
      await new Promise(resolve => setTimeout(resolve, 10 * 60 * 1000)); // 10 دقائق
    } else {
      console.log("ما قدر يدخل، بحاول بعد دقيقة...");
      await new Promise(resolve => setTimeout(resolve, 60 * 1000));
      continue;
    }

    // يطلع
    await leaveVoice();

    // يستنى ساعتين
    console.log(`[${new Date().toLocaleTimeString()}] بينتظر ساعتين...`);
    await new Promise(resolve => setTimeout(resolve, 2 * 60 * 60 * 1000)); // ساعتين
  }
}

client.on('ready', () => {
  console.log(`${client.user.username} is ready!`);
  cycle();
});

client.login(process.env.token);
