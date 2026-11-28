async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}
  
//sha256Hex("Well").then(console.log);


const inputData = document.querySelector<HTMLInputElement>('#add-block');
let info: string = '';

interface Block {
  index: number;
  data: string;
  hash: string;
  previousHash: string;
}

const blocks: Block[] = [];

const calculateHash = async (index: number, data: string, previousHash: string): Promise<string> => {
  const forHash = `${index}${data}${previousHash}`;
  return await sha256Hex(forHash);
};

let countBlocks = 0;

async function genesisBlock(): Promise<void> {
  const index = 1;
  const previousHash = "0000000000000000";
  const hash = await calculateHash(index, info, previousHash);
  
  blocks.push({
    index,
    data: info,
    hash,
    previousHash,
  });

  await render();
}

function refreshHashes(): void {
  for (let i = 0; i < blocks.length; i++) {
    const hashEl = document.getElementById(`hash-${i}`);
    const prevEl = document.getElementById(`prev-${i}`);

    if (hashEl) hashEl.textContent = `Hash: ${blocks[i].hash.slice(0, 11)}.....`;
    if (prevEl) prevEl.textContent = `Previous Hash: ${blocks[i].previousHash.slice(0, 11)}.....`;
  }
}

async function rehashFrom(i: number): Promise<void> {
  if (i > 0) {
    blocks[i].previousHash = blocks[i - 1].hash;
  }
  blocks[i].hash = await calculateHash(blocks[i].index, blocks[i].data, blocks[i].previousHash);
  refreshHashes();
}

const chain = document.getElementById('chain');

async function render(): Promise<void> {
  const currentBlock = blocks[countBlocks];

  const newBlock = document.createElement('div');
  newBlock.id = `block-${countBlocks}`;

  // 1. Строка Index
  const indexEl = document.createElement('div');
  indexEl.textContent = `Index: ${currentBlock.index}`;

  // 2. Строка Information со строкой ввода
  const infoWrapper = document.createElement('div');
  const infoLabel = document.createElement('span');
  infoLabel.textContent = 'Information: ';

  const infoInput = document.createElement('input');
  infoInput.type = 'text';
  infoInput.value = currentBlock.data; // Подставляем текущие данные блока

  // Если нужно реагировать на ввод текста пользователем:
  infoInput.addEventListener('input', (event) => {
    const target = event.target as HTMLInputElement;
    currentBlock.data = target.value;
    // Здесь в будущем можно вызвать пересчёт хеша
  });

  infoWrapper.append(infoLabel, infoInput);

  // 3. Строка Hash
  const hashEl = document.createElement('div');
  hashEl.id = `hash-${countBlocks}`;
  hashEl.textContent = `Hash: ${currentBlock.hash.slice(0, 11)}.....`;

  // 4. Строка Previous Hash
  const prevHashEl = document.createElement('div');
  prevHashEl.id = `prev-${countBlocks}`;
  prevHashEl.textContent = `Previous Hash: ${currentBlock.previousHash.slice(0, 11)}.....`;

  const blockNumber = countBlocks;

  const rehashBtn = document.createElement('button');
  rehashBtn.textContent = 'Пересчитать хеш';
  rehashBtn.addEventListener('click', () => rehashFrom(blockNumber));

  // 5. Собираем всё в карточку и добавляем в цепочку
  newBlock.append(indexEl, infoWrapper, hashEl, prevHashEl, rehashBtn);
  chain?.append(newBlock);
}

async function addBlock(): Promise<void> {
  const previousBlock = blocks[blocks.length - 1];
  const index = blocks.length + 1;
  const hash = await calculateHash(index, info, previousBlock.hash);

  blocks.push({
    index,
    data: info,
    hash,
    previousHash: previousBlock.hash,
  });

  countBlocks++;
  await render();
} 

const addBtn = document.getElementById("add-btn");
const makeBtn = document.getElementById("make-btn") as HTMLButtonElement | null;

makeBtn?.addEventListener("click", async () => {
  makeBtn.disabled = true;
  info = inputData?.value.trim() ?? '';
  await genesisBlock();
});

addBtn?.addEventListener("click", async () => {
  await addBlock();
});

async function findInvalidBlocks(): Promise<number[]> {
  const invalid: number[] = [];

  for (let i = 0; i < blocks.length; i++) {
    const current = blocks[i];

    const recalculated = await calculateHash(current.index, current.data, current.previousHash);
    const contentBroken = current.hash !== recalculated;
    const linkBroken = i > 0 && current.previousHash !== blocks[i - 1].hash;

    if (contentBroken || linkBroken) {
      invalid.push(i);
    }
  }

  return invalid;
}

function highlight(invalid: number[]): void {
  for (let i = 0; i < blocks.length; i++) {
    const element = document.getElementById(`block-${i}`);
    if (!element) continue;

    element.classList.toggle("invalid", invalid.includes(i));
  }
}

async function monitorChain(): Promise<void> {
  try {
    const invalid = await findInvalidBlocks();
    highlight(invalid);
  } catch (e) {
    console.error("Ошибка проверки:", e);
  } finally {
    setTimeout(monitorChain, 2000);
  }
}



async function run(): Promise<void> {
  monitorChain();
  console.log(blocks);
}
  
run();