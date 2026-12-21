const portrait = '/images/pic00.jpg';
const panelId = 'portfolio-webchat';
const botpressScript = 'https://cdn.botpress.cloud/webchat/v3.7/inject.js';
const botConfiguration = {
  botId: '0fd1a079-a07c-4de8-b6d6-a89e37a9316f',
  clientId: 'd118616a-87ac-4335-bc49-6adccdeb29ab',
  configuration: {
    botName: 'Ask About My Work',
    botAvatar: 'https://henryanda.com' + portrait,
    botDescription: 'Explore Henry Anda’s projects, expertise and research.',
    composerPlaceholder: 'Ask about Henry’s work',
    email: { title: 'Email Henry', link: 'mailto:contact@henryanda.com' },
    website: { title: 'Henry Anda’s portfolio', link: 'https://henryanda.com/' },
    color: '#10213c',
    themeMode: 'light',
    allowFileUpload: false,
    proactiveMessageEnabled: false,
    additionalStylesheet: `
      .bpHeaderContainer { display: none !important; }
      .bpContainer { border: 0 !important; border-radius: 0 !important; }
    `
  }
};

const launcher = document.createElement('button');
launcher.type = 'button';
launcher.className = 'work-chat-launcher';
launcher.setAttribute('aria-haspopup', 'dialog');
launcher.setAttribute('aria-controls', 'work-chat');
launcher.innerHTML = `<img src="${portrait}" alt="" width="32" height="32"> <span>Ask About My Work</span>`;

const dialog = document.createElement('dialog');
dialog.id = 'work-chat';
dialog.className = 'work-chat';
dialog.setAttribute('aria-labelledby', 'work-chat-title');
dialog.innerHTML = `
  <header class="work-chat-header">
    <img src="${portrait}" alt="" width="40" height="40">
    <h2 id="work-chat-title">Ask About My Work</h2>
    <button class="work-chat-restart" type="button" aria-label="Start a new chat" title="Start a new chat" hidden>↻</button>
    <button class="work-chat-close" type="button" aria-label="Close portfolio assistant">×</button>
  </header>
  <div class="work-chat-body">
    <div id="${panelId}"></div>
    <div class="work-chat-status" role="status">Connecting to the portfolio assistant…</div>
  </div>
  <p class="work-chat-note">Chat is powered by Botpress. Please keep personal information out of your messages.</p>`;
document.body.append(launcher, dialog);

const status = dialog.querySelector('.work-chat-status');
const closeButton = dialog.querySelector('.work-chat-close');
const restartButton = dialog.querySelector('.work-chat-restart');
let connection;

function connect() {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const timer = setTimeout(() => reject(new Error('Webchat did not initialise in time')), 20_000);
    script.src = botpressScript;
    script.addEventListener('error', () => {
      clearTimeout(timer);
      reject(new Error('Webchat script could not be loaded'));
    }, { once: true });
    script.addEventListener('load', () => {
      try {
        const client = window.botpress;
        client.on('webchat:initialized', () => {
          client.config({ configuration: { embeddedChatId: panelId } });
          restartButton.hidden = false;
          clearTimeout(timer);
          resolve(client);
        });
        client.init(botConfiguration);
      } catch (error) {
        clearTimeout(timer);
        reject(error);
      }
    }, { once: true });
    document.head.append(script);
  });
}

launcher.addEventListener('click', async () => {
  dialog.showModal();
  closeButton.focus();
  try {
    connection ??= connect();
    const client = await connection;
    status.hidden = true;
    if (dialog.open) client.open();
  } catch {
    const link = document.createElement('a');
    link.href = 'mailto:contact@henryanda.com';
    link.textContent = 'Email Henry';
    status.replaceChildren('The portfolio assistant is temporarily unavailable. ', link);
  }
});
restartButton.addEventListener('click', () => window.botpress.restartConversation());
closeButton.addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => launcher.focus());
