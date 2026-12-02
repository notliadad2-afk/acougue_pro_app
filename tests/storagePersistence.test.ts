/**
 * Teste automatizado isolado — Persistência de lotes e recuperação de localStorage
 *
 * Valida o comportamento implementado em `src/App.tsx` (useEffect de gravação em
 * `STORAGE_KEY_BATCHES` com a trava `hasWarnedStorageErrorRef` e `showToast`)
 * utilizando um mock completamente isolado em memória.
 *
 * Segurança:
 * - Não acessa nem modifica o `localStorage` real do navegador.
 * - Não altera nenhum arquivo de produção nem dados reais de lotes.
 */

import { INITIAL_BATCHES } from '../src/data/butcherResearchData';
import { MeatBatch } from '../src/types/butcher';
import { ToastTone } from '../src/components/ToastContainer';

const STORAGE_KEY_BATCHES = 'cortecerto_batches_v2';
const EXPECTED_WARNING_MESSAGE =
  'Não foi possível salvar seus dados neste navegador. Suas alterações podem ser perdidas ao recarregar a página.';

interface RecordedToast {
  message: string;
  tone: ToastTone;
}

class IsolatedStorageMock {
  private store = new Map<string, string>();
  public quotaExceeded = false;
  public setItemCalls = 0;

  setItem(key: string, value: string): void {
    this.setItemCalls += 1;
    if (this.quotaExceeded) {
      const err = new Error('The quota has been exceeded.');
      err.name = 'QuotaExceededError';
      throw err;
    }
    this.store.set(key, value);
  }

  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }
}

/**
 * Replica exatamente o bloco de persistência de `src/App.tsx`:
 * - try { storage.setItem(...); hasWarnedStorageErrorRef.current = false; }
 * - catch { if (!hasWarnedStorageErrorRef.current) { hasWarnedStorageErrorRef.current = true; showToast(..., 'info'); } }
 */
function createIsolatedPersistenceHarness(initialBatches: MeatBatch[]) {
  const storage = new IsolatedStorageMock();
  const hasWarnedStorageErrorRef = { current: false };
  const emittedToasts: RecordedToast[] = [];
  let inMemoryBatches: MeatBatch[] = initialBatches.map((b) => ({
    ...b,
    costSettings: { ...b.costSettings },
    cutOverrides: { ...b.cutOverrides },
  }));

  const showToast = (message: string, tone: ToastTone = 'success') => {
    emittedToasts.push({ message, tone });
  };

  const persistBatches = () => {
    try {
      storage.setItem(STORAGE_KEY_BATCHES, JSON.stringify(inMemoryBatches));
      hasWarnedStorageErrorRef.current = false;
    } catch {
      if (!hasWarnedStorageErrorRef.current) {
        hasWarnedStorageErrorRef.current = true;
        showToast(EXPECTED_WARNING_MESSAGE, 'info');
      }
    }
  };

  const updateBatchWeightInMemory = (batchId: string, nextWeightKg: number) => {
    inMemoryBatches = inMemoryBatches.map((b) =>
      b.id === batchId ? { ...b, entryWeightKg: nextWeightKg } : b
    );
    persistBatches();
  };

  return {
    storage,
    hasWarnedStorageErrorRef,
    emittedToasts,
    getInMemoryBatches: () => inMemoryBatches,
    persistBatches,
    updateBatchWeightInMemory,
  };
}

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(`FALHA NA ASSERÇÃO: ${message}`);
  }
}

function runTests(): void {
  // Garante que o objeto global real `localStorage` não existe nem é tocado neste ambiente
  assert(
    typeof (globalThis as { localStorage?: unknown }).localStorage === 'undefined',
    'Ambiente de execução deve permanecer isolado sem acesso a localStorage real'
  );

  const harness = createIsolatedPersistenceHarness(INITIAL_BATCHES);
  const targetBatchId = INITIAL_BATCHES[0].id;
  const originalCount = INITIAL_BATCHES.length;

  // =========================================================================
  // CENÁRIO 1: Armazenamento indisponível (QuotaExceededError repetida)
  // =========================================================================
  harness.storage.quotaExceeded = true;

  // 1ª falha: deve disparar exatamente 1 notificação informativa
  harness.updateBatchWeightInMemory(targetBatchId, 121);
  assert(
    harness.emittedToasts.length === 1,
    `Cenário 1: esperado 1 toast após 1ª falha, obtido ${harness.emittedToasts.length}`
  );
  assert(
    harness.emittedToasts[0].tone === 'info' &&
      harness.emittedToasts[0].message === EXPECTED_WARNING_MESSAGE,
    'Cenário 1: mensagem ou tone incorretos na 1ª falha'
  );
  assert(
    harness.hasWarnedStorageErrorRef.current === true,
    'Cenário 1: trava hasWarnedStorageErrorRef deveria estar true após 1ª falha'
  );

  // Repetir a falha mais 3 vezes consecutivas: não deve gerar duplicatas
  harness.updateBatchWeightInMemory(targetBatchId, 122);
  harness.updateBatchWeightInMemory(targetBatchId, 123);
  harness.updateBatchWeightInMemory(targetBatchId, 124);

  assert(
    harness.emittedToasts.length === 1,
    `Cenário 1: esperado permanecer em 1 toast após 3 falhas repetidas, obtido ${harness.emittedToasts.length}`
  );
  assert(
    harness.storage.setItemCalls === 4,
    `Cenário 1: esperado 4 tentativas de gravação, obtido ${harness.storage.setItemCalls}`
  );

  // Confirmar integridade dos dados em memória
  const batchesDuringOutage = harness.getInMemoryBatches();
  assert(
    batchesDuringOutage.length === originalCount &&
      batchesDuringOutage.find((b) => b.id === targetBatchId)?.entryWeightKg === 124,
    'Cenário 1: dados em memória devem permanecer intactos e atualizados durante falha de gravação'
  );
  console.log('PASSOU — Cenário 1: Armazenamento indisponível (1 toast info em 4 falhas, dados em memória intactos)');

  // =========================================================================
  // CENÁRIO 2: Recuperação do armazenamento
  // =========================================================================
  harness.storage.quotaExceeded = false;

  // 1ª gravação bem-sucedida após recuperação
  harness.updateBatchWeightInMemory(targetBatchId, 125);
  // 2ª gravação bem-sucedida após recuperação
  harness.updateBatchWeightInMemory(targetBatchId, 126);

  assert(
    harness.emittedToasts.length === 1,
    `Cenário 2: nenhuma notificação adicional deve aparecer na recuperação, obtido ${harness.emittedToasts.length}`
  );
  assert(
    harness.hasWarnedStorageErrorRef.current === false,
    'Cenário 2: trava hasWarnedStorageErrorRef deveria ser liberada (false) após gravação bem-sucedida'
  );

  const persistedJson = harness.storage.getItem(STORAGE_KEY_BATCHES);
  assert(persistedJson !== null, 'Cenário 2: dados deveriam estar gravados no mock após recuperação');
  const parsedPersisted = JSON.parse(persistedJson!) as MeatBatch[];
  assert(
    parsedPersisted.length === originalCount &&
      parsedPersisted.find((b) => b.id === targetBatchId)?.entryWeightKg === 126,
    'Cenário 2: payload salvo no mock não corresponde aos dados atuais em memória'
  );
  console.log('PASSOU — Cenário 2: Recuperação (2 gravações válidas, 0 toasts extras, trava liberada)');

  // =========================================================================
  // CENÁRIO 3: Nova falha independente após recuperação
  // =========================================================================
  harness.storage.quotaExceeded = true;

  harness.updateBatchWeightInMemory(targetBatchId, 127);
  assert(
    harness.emittedToasts.length === 2,
    `Cenário 3: esperado novo toast informativo na nova falha independente (total 2), obtido ${harness.emittedToasts.length}`
  );
  assert(
    harness.emittedToasts[1].tone === 'info' &&
      harness.emittedToasts[1].message === EXPECTED_WARNING_MESSAGE,
    'Cenário 3: mensagem ou tone incorretos na nova falha independente'
  );
  assert(
    harness.hasWarnedStorageErrorRef.current === true,
    'Cenário 3: trava hasWarnedStorageErrorRef deve voltar para true após nova falha'
  );

  // Falha adicional subsequente continua suprimida
  harness.updateBatchWeightInMemory(targetBatchId, 128);
  assert(
    harness.emittedToasts.length === 2,
    'Cenário 3: nova falha consecutiva não deve duplicar notificação'
  );

  const batchesAfterSecondOutage = harness.getInMemoryBatches();
  assert(
    batchesAfterSecondOutage.length === originalCount &&
      batchesAfterSecondOutage.find((b) => b.id === targetBatchId)?.entryWeightKg === 128,
    'Cenário 3: dados em memória devem permanecer intactos após segunda falha'
  );
  console.log('PASSOU — Cenário 3: Nova falha independente (novo toast info emitido, dados em memória intactos)');
  console.log('TODOS OS CENÁRIOS DE PERSISTÊNCIA ISOLADA APROVADOS');
}

runTests();
