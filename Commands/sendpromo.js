const path = require("path");
const fs = require("fs");
const {
  SlashCommandBuilder,
  AttachmentBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionFlagsBits,
  EmbedBuilder,
} = require("discord.js");

const END_UNIX = 1774555140; // 26 March 2026, 23:59 UAE time

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildButtons(url) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setLabel("Reclamar ahora")
      .setStyle(ButtonStyle.Link)
      .setURL(url)
  );
}

function buildEmbed() {
  return new EmbedBuilder()
    .setColor(0xff3c1a)
    .setAuthor({ name: "NEOMAAA Funded" })
    .setTitle("🔥 ¡La Locura de Marzo está ACTIVA!")
    .setDescription(
      `Esto no es solo una promo — es tu oportunidad de ir más lejos.

Del 23 al 26 de marzo, NEOMAAA Funded lanza un **50% OFF** en todos los productos Prime y Origin.

➡️ **Código:** \`MARZO50\`
📅 **Termina:** <t:${END_UNIX}:F>
⏳ **Tiempo restante:** <t:${END_UNIX}:R>

💰 **Bonus:**
Todos los que compren con el código **MARZO50** entran automáticamente en un sorteo de **$500,000 en CHALLENGES.**

Opera mejor. Crece más rápido. Gana más.

⏳ **No hay segunda oportunidad.**

*Operar conlleva riesgo. Aplican Términos y Condiciones.*`
    )
    .setFooter({ text: "Promoción NEOMAAA Funded" });
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("sendpromo")
    .setDescription("Enviar promoción NEOMAAA por DM")
    .addStringOption((option) =>
      option
        .setName("mode")
        .setDescription("Elegir test o live")
        .setRequired(true)
        .addChoices(
          { name: "test", value: "test" },
          { name: "live", value: "live" }
        )
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction) {
    await interaction.deferReply({ flags: 64 });

    const mode = interaction.options.getString("mode");
    const targetRoleId = process.env.TARGET_ROLE_ID;
    const promoUrl = process.env.PROMO_URL;
    const testUserId = process.env.TEST_USER_ID;

    if (!targetRoleId || !promoUrl) {
      return interaction.editReply("Falta TARGET_ROLE_ID o PROMO_URL en el archivo .env");
    }

    const espPath = path.resolve(__dirname, "..", "assets", "ESP_SQUARE.png");

    if (!fs.existsSync(espPath)) {
      return interaction.editReply(`ESP_SQUARE.png no encontrado en:\n${espPath}`);
    }

    const guild = interaction.guild;
    await guild.members.fetch();

    let targets = [];

    if (mode === "test") {
      if (!testUserId) {
        return interaction.editReply("Falta TEST_USER_ID en el archivo .env");
      }

      const testMember = await guild.members.fetch(testUserId).catch(() => null);

      if (!testMember) {
        return interaction.editReply("Usuario de prueba no encontrado en este servidor.");
      }

      targets = [testMember];
    } else {
      const members = guild.members.cache.filter(
        (member) => !member.user.bot && member.roles.cache.has(targetRoleId)
      );

      targets = [...members.values()];
    }

    if (targets.length === 0) {
      return interaction.editReply("No se encontraron usuarios objetivo.");
    }

    let sent = 0;
    let failed = 0;
    const failedUsers = [];

    for (const member of targets) {
      try {
        const espBanner = new AttachmentBuilder(espPath, {
          name: "esp.png",
        });

        await member.send({
          embeds: [buildEmbed().setImage("attachment://esp.png")],
          files: [espBanner],
          components: [buildButtons(promoUrl)],
        });

        sent++;
        console.log(`Enviado a ${member.user.tag}`);
      } catch (err) {
        failed++;
        failedUsers.push(`${member.user.tag} (${member.id})`);
        console.log(`Omitido ${member.user.tag}: ${err.message}`);
      }

      await sleep(2000);
    }

    console.log("========== RESUMEN SENDPROMO ==========");
    console.log(`Modo: ${mode}`);
    console.log(`Enviados: ${sent}`);
    console.log(`Fallidos: ${failed}`);

    if (failedUsers.length > 0) {
      console.log("Usuarios fallidos:");
      for (const user of failedUsers) {
        console.log(`- ${user}`);
      }
    }

    await interaction.editReply(
      `Listo.\nModo: **${mode}**\nEnviados: **${sent}**\nFallidos: **${failed}**`
    );
  },
};