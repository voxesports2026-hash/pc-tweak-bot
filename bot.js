import {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  EmbedBuilder,
  Colors,
} from "discord.js";

const BOT_TOKEN = process.env.BOT_TOKEN;
const ADMIN_ID = "1321788014409814051";
const MAX_USES = 3;

if (!BOT_TOKEN) {
  console.error("FEHLER: BOT_TOKEN ist nicht gesetzt!");
  process.exit(1);
}

const usageMap = new Map();

const cpuTweaks = {
  intel: [
    "Setze den Windows-Energieplan auf **Höchstleistung** (powercfg /setactive 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c)",
    "Deaktiviere **Intel Turbo Boost Throttling** in den BIOS-Einstellungen für stabile FPS",
    "Aktiviere **XMP/DOCP** im BIOS für optimalen RAM-Takt",
    "Setze **CPU-Affinität** für dein Spiel auf alle Kerne (Task-Manager → Details → Affinität)",
  ],
  amd: [
    "Aktiviere **AMD Ryzen Balanced** Energieplan (besser als Windows-Standard für Ryzen)",
    "Aktiviere **Precision Boost Overdrive (PBO)** im BIOS für mehr Boost-Takt",
    "Aktiviere **XMP/EXPO** im BIOS für optimale RAM-Geschwindigkeit",
    "Deaktiviere **fTPM** im BIOS falls du Mikroruckler hast",
  ],
};

const gpuTweaks = {
  nvidia: [
    "Öffne **NVIDIA Systemsteuerung** → 3D-Einstellungen → Energieverwaltung: **Maximale Leistung**",
    "Setze **Shader-Cache** auf unbegrenzt",
    "Aktiviere **Hardware-beschleunigtes GPU-Scheduling (HAGS)** in Windows → Einstellungen → Grafik",
    "Deaktiviere **NVIDIA Overlay** (GeForce Experience) wenn nicht gebraucht",
    "Setze **Texturfilter-Qualität** auf Leistung",
  ],
  amd: [
    "Öffne **AMD Software** → Leistung → Abstimmung aktivieren",
    "Aktiviere **Radeon Anti-Lag** für weniger Input-Latenz",
    "Aktiviere **Hardware-beschleunigtes GPU-Scheduling (HAGS)** in Windows → Einstellungen → Grafik",
    "Setze **Texturfilterqualität** auf Leistung in den AMD-Treiber-Einstellungen",
  ],
  intel: [
    "Aktualisiere auf die **neuesten Intel Arc-Treiber**",
    "Aktiviere **ReBAR/SAM** im BIOS für bessere GPU-Performance",
    "Aktiviere **Hardware-beschleunigtes GPU-Scheduling (HAGS)** in Windows → Einstellungen → Grafik",
  ],
};

const ramTweaks = {
  low: [
    "**8GB RAM**: Schließe alle Hintergrundprogramme vor dem Spielen",
    "Erhöhe die **Auslagerungsdatei** auf das 1,5-fache deines RAMs: System → Erweitert → Leistung → Virtueller Arbeitsspeicher",
    "Upgrade auf **16GB** wird dringend empfohlen für moderne Spiele",
  ],
  medium: [
    "**16GB RAM**: Aktiviere **XMP/DOCP** im BIOS für maximale RAM-Geschwindigkeit",
    "Stelle sicher, dass der RAM im **Dual-Channel** läuft (zwei Riegel in den richtigen Slots laut Mainboard-Handbuch)",
    "Deaktiviere **Memory Compression** via PowerShell (Admin): `Disable-MMAgent -mc`",
  ],
  high: [
    "**32GB+ RAM**: Setze RAM-Timings manuell im BIOS für optimale Latenz",
    "Deaktiviere **Memory Compression** via PowerShell (Admin): `Disable-MMAgent -mc`",
    "Nutze eine **RAM-Disk** für Shader-Cache deiner Spiele",
  ],
};

const generalTweaks = [
  "Deaktiviere **Xbox Game Bar** (Windows → Einstellungen → Gaming → Xbox Game Bar → Aus)",
  "Deaktiviere **Spielmodus** für stabilere FPS (Windows → Einstellungen → Gaming → Spielmodus → Aus)",
  "Führe `sfc /scannow` als Admin aus um Windows-Systemdateien zu reparieren",
  "Setze dein Spiel im Task-Manager auf **Hohe Priorität**",
  "Deaktiviere **Vollbild-Optimierungen**: Rechtsklick auf .exe → Eigenschaften → Kompatibilität",
];

function detectCpu(cpu) {
  const l = cpu.toLowerCase();
  if (l.includes("intel") || l.includes("i3") || l.includes("i5") || l.includes("i7") || l.includes("i9") || l.includes("core")) return "intel";
  if (l.includes("amd") || l.includes("ryzen") || l.includes("threadripper")) return "amd";
  return null;
}

function detectGpu(gpu) {
  const l = gpu.toLowerCase();
  if (l.includes("nvidia") || l.includes("rtx") || l.includes("gtx") || l.includes("geforce")) return "nvidia";
  if (l.includes("amd") || l.includes("radeon") || l.includes("rx ")) return "amd";
  if (l.includes("intel") || l.includes("arc") || l.includes("iris") || l.includes("uhd")) return "intel";
  return null;
}

function detectRam(ram) {
  const match = ram.toLowerCase().match(/(\d+)\s*gb/);
  if (match) {
    const gb = parseInt(match[1]);
    if (gb <= 8) return "low";
    if (gb <= 16) return "medium";
    return "high";
  }
  return "medium";
}

function buildEmbed(cpu, gpu, ram, usesLeft) {
  const cpuBrand = detectCpu(cpu);
  const gpuBrand = detectGpu(gpu);
  const ramTier = detectRam(ram);

  const cpuTips = cpuBrand ? cpuTweaks[cpuBrand] : [
    "Aktiviere **XMP/DOCP** im BIOS für optimale RAM-Geschwindigkeit",
    "Setze den **Energieplan** auf Höchstleistung",
  ];
  const gpuTips = gpuBrand ? gpuTweaks[gpuBrand] : [
    "Aktualisiere auf die **neuesten Grafiktreiber**",
    "Aktiviere **Hardware-beschleunigtes GPU-Scheduling** in Windows",
  ];
  const ramTips = ramTweaks[ramTier];

  return new EmbedBuilder()
    .setTitle("⚡ Personalisierte PC-Tweaks")
    .setColor(Colors.Blue)
    .setDescription(`Tweaks für dein System:\n🧠 **CPU:** ${cpu}\n🎮 **GPU:** ${gpu}\n💾 **RAM:** ${ram}`)
    .addFields(
      {
        name: `🧠 CPU-Tweaks (${cpuBrand ? cpuBrand.toUpperCase() : "Allgemein"})`,
        value: cpuTips.slice(0, 3).join("\n\n"),
      },
      {
        name: `🎮 GPU-Tweaks (${gpuBrand ? gpuBrand.toUpperCase() : "Allgemein"})`,
        value: gpuTips.slice(0, 3).join("\n\n"),
      },
      {
        name: "💾 RAM-Tweaks",
        value: ramTips.join("\n\n"),
      },
      {
        name: "🔧 Allgemeine Windows-Tweaks",
        value: generalTweaks.slice(0, 3).join("\n\n"),
      },
      {
        name: "⚠️ Nutzungen übrig",
        value: usesLeft > 0
          ? `Du hast noch **${usesLeft}** ${usesLeft === 1 ? "Nutzung" : "Nutzungen"} übrig.`
          : "Du hast **keine Nutzungen** mehr übrig. Nutze `/request` um mehr zu bekommen.",
      }
    )
    .setFooter({ text: "PC Tweak Bot • Alle Änderungen auf eigene Gefahr!" })
    .setTimestamp();
}

const commands = [
  new SlashCommandBuilder()
    .setName("tweak")
    .setDescription("Erhalte personalisierte PC-Tweaks für dein System")
    .addStringOption(opt =>
      opt.setName("cpu").setDescription("Deine CPU (z.B. Intel i7-12700K oder AMD Ryzen 5 5600X)").setRequired(true)
    )
    .addStringOption(opt =>
      opt.setName("gpu").setDescription("Deine GPU (z.B. RTX 3080 oder RX 6700 XT)").setRequired(true)
    )
    .addStringOption(opt =>
      opt.setName("ram").setDescription("Dein RAM (z.B. 16GB DDR4 oder 32GB DDR5)").setRequired(true)
    ),
  new SlashCommandBuilder()
    .setName("request")
    .setDescription("Sende eine Anfrage an den Admin für mehr Nutzungen")
    .addStringOption(opt =>
      opt.setName("grund").setDescription("Warum möchtest du mehr Nutzungen?").setRequired(true)
    ),
  new SlashCommandBuilder()
    .setName("uses")
    .setDescription("Zeigt wie viele Nutzungen du noch übrig hast"),
].map(cmd => cmd.toJSON());

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once("clientReady", async () => {
  console.log(`✅ Bot online: ${client.user.tag}`);

  const rest = new REST({ version: "10" }).setToken(BOT_TOKEN);
  try {
    for (const guild of client.guilds.cache.values()) {
      await rest.put(Routes.applicationGuildCommands(client.user.id, guild.id), { body: [] });
    }
    console.log("🧹 Alte Guild-Commands gelöscht");
    await rest.put(Routes.applicationCommands(client.user.id), { body: commands });
    console.log("✅ Slash-Commands registriert");
  } catch (err) {
    console.error("❌ Fehler beim Registrieren der Commands:", err);
  }
});

client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;

  const { commandName, user } = interaction;

  if (commandName === "tweak") {
    const uses = usageMap.get(user.id) ?? 0;

    if (uses >= MAX_USES) {
      await interaction.reply({
        content: "❌ Du hast deine **3 kostenlosen Nutzungen** aufgebraucht!\nNutze `/request`, um eine Anfrage an den Admin zu schicken.",
        ephemeral: true,
      });
      return;
    }

    const cpu = interaction.options.getString("cpu", true);
    const gpu = interaction.options.getString("gpu", true);
    const ram = interaction.options.getString("ram", true);

    const newUses = uses + 1;
    usageMap.set(user.id, newUses);
    const usesLeft = MAX_USES - newUses;

    await interaction.reply({ embeds: [buildEmbed(cpu, gpu, ram, usesLeft)] });
    console.log(`[TWEAK] ${user.tag} (${user.id}) — Nutzung ${newUses}/${MAX_USES}`);
  }

  if (commandName === "uses") {
    const uses = usageMap.get(user.id) ?? 0;
    const usesLeft = MAX_USES - uses;
    await interaction.reply({
      content: `Du hast noch **${usesLeft}/${MAX_USES}** Nutzungen übrig.`,
      ephemeral: true,
    });
  }

  if (commandName === "request") {
    const grund = interaction.options.getString("grund", true);
    try {
      const admin = await client.users.fetch(ADMIN_ID);
      await admin.send(
        `📩 **Neue Anfrage von ${user.tag} (\`${user.id}\`)**\n\n**Grund:** ${grund}\n\n_Antworte dem Nutzer direkt per DM wenn du ihn freischaltest._`
      );
      await interaction.reply({
        content: "✅ Deine Anfrage wurde an den Admin geschickt!",
        ephemeral: true,
      });
      console.log(`[REQUEST] ${user.tag} (${user.id}) — Grund: ${grund}`);
    } catch (err) {
      console.error("Fehler beim Senden der Admin-DM:", err);
      await interaction.reply({
        content: "❌ Konnte keine DM an den Admin senden. Bitte versuche es später erneut.",
        ephemeral: true,
      });
    }
  }
});

client.on("error", err => console.error("Discord Client Fehler:", err));

client.login(BOT_TOKEN);
