require('dotenv').config();
const { Telegraf } = require('telegraf');

const bot = new Telegraf(process.env.BOT_TOKEN);
const ADMIN_ID = process.env.ADMIN_ID;

// Channel ID yang diizinkan
const ALLOWED_CHANNEL_IDS = [
  -1002714734450,
  -1002800907773,
  -1002653583448,
  -1002526035850,
  -1002747128150
];

// Menyimpan pending requests
let pendingUsers = {}; // key: "<channelId>:<userId>"

// Ketika ada user request join
bot.on('chat_join_request', async (ctx) => {
  const user = ctx.chatJoinRequest.from;
  const userId = user.id;
  const username = user.username ? `@${user.username}` : `${user.first_name}`;
  const channelId = ctx.chatJoinRequest.chat.id;
  const channelTitle = ctx.chatJoinRequest.chat.title;

  if (!ALLOWED_CHANNEL_IDS.includes(channelId)) {
    console.log(`❌ Join request dari channel tidak dikenal: ${channelId}`);
    return;
  }

  const key = `${channelId}:${userId}`;
  pendingUsers[key] = ctx.chatJoinRequest;

  await ctx.telegram.sendMessage(
    ADMIN_ID,
    `🔔 <b>Permintaan join baru</b>\n\n👤 <b>Nama:</b> ${username}\n🆔 <b>ID:</b> <code>${userId}</code>\n📢 <b>Channel:</b> ${channelTitle}\n\n✅ Approve: <code>/approve ${channelId} ${userId}</code>\n❌ Tolak: <code>/deny ${channelId} ${userId}</code>`,
    { parse_mode: 'HTML' }
  );
});

// Perintah untuk approve
bot.command('approve', async (ctx) => {
  const fromId = ctx.from.id.toString();
  if (fromId !== ADMIN_ID) return ctx.reply('❌ Kamu bukan admin.');

  const parts = ctx.message.text.split(' ');
  if (parts.length !== 3) {
    return ctx.reply('⚠️ Format salah. Gunakan: /approve <channel_id> <user_id>');
  }

  const channelId = parseInt(parts[1]);
  const userId = parts[2];
  const key = `${channelId}:${userId}`;

  if (!pendingUsers[key]) {
    return ctx.reply('⚠️ Tidak ada permintaan pending untuk kombinasi itu.');
  }

  try {
    await ctx.telegram.approveChatJoinRequest(channelId, parseInt(userId));
    delete pendingUsers[key];
    ctx.reply(`✅ User <code>${userId}</code> berhasil di-approve di channel <code>${channelId}</code>.`, { parse_mode: 'HTML' });
  } catch (err) {
    console.error('❌ Gagal approve:', err);
    ctx.reply('❌ Gagal approve. Pastikan bot adalah admin di channel tersebut.');
  }
});

// Perintah untuk tolak
bot.command('deny', async (ctx) => {
  const fromId = ctx.from.id.toString();
  if (fromId !== ADMIN_ID) return ctx.reply('❌ Kamu bukan admin.');

  const parts = ctx.message.text.split(' ');
  if (parts.length !== 3) {
    return ctx.reply('⚠️ Format salah. Gunakan: /deny <channel_id> <user_id>');
  }

  const channelId = parseInt(parts[1]);
  const userId = parts[2];
  const key = `${channelId}:${userId}`;

  if (!pendingUsers[key]) {
    return ctx.reply('⚠️ Tidak ada permintaan pending untuk kombinasi itu.');
  }

  try {
    await ctx.telegram.declineChatJoinRequest(channelId, parseInt(userId));
    delete pendingUsers[key];
    ctx.reply(`❌ User <code>${userId}</code> telah ditolak dari channel <code>${channelId}</code>.`, { parse_mode: 'HTML' });
  } catch (err) {
    console.error('❌ Gagal tolak:', err);
    ctx.reply('❌ Gagal menolak. Pastikan bot adalah admin di channel tersebut.');
  }
});

bot.launch();
console.log('🤖 Bot multi-channel dengan fitur tolak/approve aktif...');
