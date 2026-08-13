/* eslint-disable @typescript-eslint/no-explicit-any */
import { Buffer } from 'buffer';
import { EventEmitter } from 'events';

/**
 * Represents a node within the cache's internal doubly linked list.
 * @internal
 */
class Node<T> {
  public key: string;
  public value: T;
  public keySize: number = 0;
  public valueSize: number = 0;
  public prev: Node<T> | null = null;
  public next: Node<T> | null = null;

  constructor(key: string, value: T) {
    this.key = key;
    this.value = value;
  }
}

/**
 * Defines the structure for cache statistics.
 */
export interface CacheStats {
  /** The number of successful cache retrievals. */
  hits: number;
  /** The number of failed cache retrievals. */
  misses: number;
  /** The total number of keys in the cache. */
  keys: number;
  /** The total size of all keys and values in the cache, in bytes. */
  size: number;
  /** The number of items evicted from the cache due to size or key limits. */
  evictions: number;
}

/**
 * Defines the configuration options for a MemCache instance.
 */
export interface CacheOptions<T> {
  /** If true, all values are stringified before being stored. Defaults to `false`. */
  forceString?: boolean;
  /** If true, deep clones are used for storing and retrieving values. Defaults to `true`. */
  useClones?: boolean;
  /** The maximum number of keys allowed in the cache. If exceeded, the least recently used items are evicted. Defaults to `-1` (no limit). */
  maxKeys?: number;
  /** The maximum size of the cache in bytes. If exceeded, the least recently used items are evicted. Takes precedence over `maxKeys`. Defaults to `-1` (no limit). */
  maxSize?: number;
  /** A function to validate values before they are set. If it returns `false`, the `set` operation will fail. */
  valueValidator?: (value: T) => boolean;
}

/**
 * A robust, memory-aware, and observable in-memory LRU cache.
 * @template T The type of values to be stored in the cache. Defaults to `any`.
 *
 * @fires set Emitted when a key is set. `(key: string | number, value: T) => void`
 * @fires del Emitted when a key is explicitly deleted. `(key: string | number, value: T) => void`
 * @fires evict Emitted when a key is evicted due to size/key limits. `(key: string | number, value: T) => void`
 * @fires flush Emitted when the cache is flushed. `() => void`
 */
export class MemCache<T = any> extends EventEmitter {
  private data: Map<string, Node<T>> = new Map();
  private head: Node<T> | null = null;
  private tail: Node<T> | null = null;

  private options: Required<CacheOptions<T>>;
  private stats: CacheStats;

  /**
   * Creates an instance of MemCache.
   * @param options Configuration options for the cache.
   */
  constructor(options: CacheOptions<T> = {}) {
    super();

    // Validate options at initialization
    if (options.maxSize !== undefined && (typeof options.maxSize !== 'number' || options.maxSize < 0)) {
      throw new Error('Option "maxSize" must be a positive number.');
    }
    if (options.maxKeys !== undefined && (typeof options.maxKeys !== 'number' || options.maxKeys < 0)) {
      throw new Error('Option "maxKeys" must be a positive number.');
    }
    if (options.valueValidator !== undefined && typeof options.valueValidator !== 'function') {
      throw new Error('Option "valueValidator" must be a function.');
    }

    this.options = {
      forceString: options.forceString || false,
      useClones: options.useClones ?? true,
      maxKeys: options.maxKeys ?? -1,
      maxSize: options.maxSize ?? -1,
      valueValidator: options.valueValidator || (() => true),
    };

    this.stats = {
      hits: 0,
      misses: 0,
      keys: 0,
      size: 0,
      evictions: 0,
    };
  }

  /**
   * Retrieves a value from the cache and promotes it to the most recently used position.
   * @param key The key to retrieve.
   * @returns The cached value, or `undefined` if the key is not found.
   */
  get(key: string | number): T | undefined {
    this.validateKey(key);
    const keyStr = String(key);

    const node = this.data.get(keyStr);
    if (node) {
      this.stats.hits++;
      this._unlinkNode(node);
      this._addToHead(node);
      return this.unwrap(node.value);
    } else {
      this.stats.misses++;
      return undefined;
    }
  }

  /**
   * Returns an object of all values currently in the cache.
   * @returns An object of values.
   */
  getAll(): { [key: string]: T } {
    const finalKeyVal: { [key: string]: T } = {}

    for (const [key, value] of this.data.entries()) {
      finalKeyVal[key] = this.unwrap(value.value)
    }

    return finalKeyVal
  }

  /**
   * Retrieves a value from the cache without affecting its LRU position.
   * @param key The key to retrieve.
   * @returns The cached value, or `undefined` if the key is not found.
   */
  peek(key: string | number): T | undefined {
    this.validateKey(key);
    const node = this.data.get(String(key));
    return node ? this.unwrap(node.value) : undefined;
  }

  /**
   * Retrieves multiple values from the cache at once.
   * @param keys An array of keys to retrieve.
   * @returns A `Map` where keys are the requested keys and values are the cached values. If a key is not found, its value will be `undefined`.
   */
  mget(keys: (string | number)[]): Map<string | number, T | undefined> {
    if (!Array.isArray(keys)) {
      throw new Error('The keys argument has to be an array.');
    }
    const result = new Map<string | number, T | undefined>();
    for (const key of keys) {
      result.set(key, this.get(key));
    }
    return result;
  }

  /**
 * Sets a key-value pair in the cache. This is the definitive, corrected version.
 * It adds/updates the item first, then evicts items if limits are exceeded.
 * @returns `true` if the value was set successfully, `false` otherwise (e.g., if the value is too large to ever fit).
 */
  set(key: string | number, value: T): boolean {
    this.validateKey(key);
    const keyStr = String(key);

    if (!this.options.valueValidator(value)) {
      return false;
    }

    let processedValue: T | string = value;
    if (this.options.forceString && typeof value !== 'string') {
      processedValue = JSON.stringify(value);
    }

    const keySize = this._calculateByteSize(keyStr);
    const valueSize = this._calculateByteSize(processedValue);
    const newEntrySize = keySize + valueSize;

    const wrappedValue = this.wrap(processedValue as T);


    // 1. Reject if a single item is larger than the whole cache.
    if (this.options.maxSize > -1 && newEntrySize > this.options.maxSize) {
      // Ensure old value is deleted if it exists, as the update fails.
      if (this.data.has(keyStr)) {
        this.del(keyStr);
      }
      return false;
    }

    const existentNode = this.data.get(keyStr);

    if (existentNode) {
      // 2. Update existing item.
      const oldEntrySize = existentNode.keySize + existentNode.valueSize;
      this.stats.size -= oldEntrySize;

      existentNode.value = wrappedValue;
      existentNode.keySize = keySize;
      existentNode.valueSize = valueSize;

      this.stats.size += newEntrySize;
      this._unlinkNode(existentNode);
      this._addToHead(existentNode);
    } else {
      // 3. Add new item.
      const newNode = new Node<T>(keyStr, wrappedValue);
      newNode.keySize = keySize;
      newNode.valueSize = valueSize;

      this.data.set(keyStr, newNode);
      this._addToHead(newNode);
      this.stats.size += newEntrySize;
      this.stats.keys++;
    }

    // 4. Now, evict until we are under the limits (size and keys).
    this._evict();

    this.emit('set', key, value);
    return true;
  }

  /**
   * Sets multiple key-value pairs at once.
   * @param entries An array of `{key, value}` objects to set.
   * @returns `true` if all entries were set successfully, `false` if any failed validation.
   */
  mset(entries: { key: string | number; value: T }[]): boolean {
    if (!Array.isArray(entries)) {
      throw new Error('The entries argument has to be an array of {key, value} objects.');
    }
    let allSuccess = true;
    for (const entry of entries) {
      if (!this.set(entry.key, entry.value)) {
        allSuccess = false;
      }
    }
    return allSuccess;
  }

  /**
   * Deletes one or more keys from the cache.
   * @param keys A single key or an array of keys to delete.
   * @returns The number of keys that were successfully deleted.
   */
  del(keys: string | number | (string | number)[]): number {
    const keysArray = Array.isArray(keys) ? keys : [keys];
    let deletedCount = 0;

    for (const key of keysArray) {
      this.validateKey(key);
      const keyStr = String(key);
      const deletedNode = this._del(keyStr);

      if (deletedNode) {
        this.emit('del', deletedNode.key, this.unwrap(deletedNode.value));
        deletedCount++;
      }
    }
    return deletedCount;
  }

  /**
   * Retrieves a value for a key and then deletes the key from the cache.
   * @param key The key to take.
   * @returns The value associated with the key, or `undefined` if not found.
   */
  take(key: string | number): T | undefined {
    this.validateKey(key);
    const node = this.data.get(String(key));

    if (node) {
      this.stats.hits++;
      const value = this.unwrap(node.value);
      this.del(key);
      return value;
    } else {
      this.stats.misses++;
      return undefined;
    }
  }

  /**
   * Checks if a key exists in the cache.
   * @param key The key to check.
   * @returns `true` if the key exists, `false` otherwise.
   */
  has(key: string | number): boolean {
    this.validateKey(key);
    return this.data.has(String(key));
  }

  /**
   * Returns an array of all keys currently in the cache, in order from most
   * recently used to least recently used.
   * @returns An array of string keys.
   */
  keys(): string[] {
    const keyList: string[] = [];
    let currentNode = this.head;
    while (currentNode) {
      keyList.push(currentNode.key);
      currentNode = currentNode.next;
    }
    return keyList;
  }

  /**
   * Returns a copy of the cache's statistics object.
   * @returns A `CacheStats` object.
   */
  getStats(): CacheStats {
    return { ...this.stats };
  }

  /**
   * Deletes all keys and data from the cache and resets statistics.
   */
  flushAll(): void {
    this.data.clear();
    this.head = null;
    this.tail = null;
    this.stats = { hits: 0, misses: 0, keys: 0, size: 0, evictions: 0 };
    this.emit('flush');
  }

  /**
   * Resets the hit, miss, and eviction statistics.
   */
  flushStats(): void {
    this.stats.hits = 0;
    this.stats.misses = 0;
    this.stats.evictions = 0;
  }

  /**
   * Returns the total number of keys in the cache.
   * @returns The number of keys.
   */
  getCount(): number {
    return this.data.size;
  }

  // --- PRIVATE HELPERS ---

  // Core deletion logic: unlinks, removes from map, updates stats. Does not emit.
  private _del(keyStr: string): Node<T> | undefined {
    const node = this.data.get(keyStr);
    if (node) {
      this.stats.size -= (node.keySize + node.valueSize);
      this.stats.keys--;
      this._unlinkNode(node);
      this.data.delete(keyStr);
      return node;
    }
    return undefined;
  }

  // Removes a node from the doubly linked list.
  private _unlinkNode(node: Node<T>): void {
    if (!node.prev) { this.head = node.next; }
    else { node.prev.next = node.next; }

    if (!node.next) { this.tail = node.prev; }
    else { node.next.prev = node.prev; }
  }

  // Adds a node to the head of the doubly linked list.
  private _addToHead(node: Node<T>): void {
    node.next = this.head;
    node.prev = null;
    if (this.head) { this.head.prev = node; }
    this.head = node;
    if (!this.tail) { this.tail = node; }
  }

  /**
   * Evicts items until the cache is under its configured limits.
   */
  private _evict(): void {
    const sizeLimit = this.options.maxSize > -1 ? this.options.maxSize : Infinity;
    const keyLimit = this.options.maxKeys > -1 ? this.options.maxKeys : Infinity;

    while (this.tail && (this.stats.size > sizeLimit || this.stats.keys > keyLimit)) {
      const nodeToEvict = this.tail;
      const evictedNode = this._del(nodeToEvict.key);
      if (evictedNode) {
        this.stats.evictions++;
        this.emit('evict', evictedNode.key, this.unwrap(evictedNode.value));
      } else {
        break;
      }
    }
  }

  // Validates the key type.
  private validateKey(key: string | number): void {
    const type = typeof key;
    if (type !== 'string' && type !== 'number') {
      throw new Error(`The key argument has to be of type 'string' or 'number'. Found: '${type}'`);
    }
  }

  // Wraps a value for storage, cloning if configured.
  private wrap(value: T): T {
    return this.options.useClones ? this.clone(value) : value;
  }

  // Unwraps a value for retrieval, cloning if configured.
  private unwrap(value: T, asClone: boolean = true): T {
    return (this.options.useClones && asClone) ? this.clone(value) : value;
  }

  private _calculateByteSize(value: any): number {
    if (value === null || value === undefined) {
      return 0;
    }
    const type = typeof value;
    if (type === 'string') {
      return Buffer.byteLength(value, 'utf8');
    }
    if (type === 'number') {
      return 8;
    }
    if (type === 'boolean') {
      return 4;
    }
    if (type === 'object' && Buffer.isBuffer(value)) {
      return value.length;
    }
    return 0;
  }


  // Deep clones a value, handling circular references and special types.
  private clone(value: T): T {
    const seen = new Map<any, any>();
    const _clone = (val: any): any => {
      if (val === null || typeof val !== 'object') return val;
      if (seen.has(val)) return seen.get(val);
      if (val instanceof Date) {
        const newDate = new Date(val.getTime());
        seen.set(val, newDate);
        return newDate;
      }
      if (Buffer.isBuffer(val)) {
        const newBuffer = Buffer.from(val);
        seen.set(val, newBuffer);
        return newBuffer;
      }
      if (val instanceof Map) {
        const newMap = new Map();
        seen.set(val, newMap);
        val.forEach((v, k) => newMap.set(_clone(k), _clone(v)));
        return newMap;
      }
      if (val instanceof Set) {
        const newSet = new Set();
        seen.set(val, newSet);
        val.forEach(v => newSet.add(_clone(v)));
        return newSet;
      }
      if (Array.isArray(val)) {
        const newArray: any[] = [];
        seen.set(val, newArray);
        for (let i = 0; i < val.length; i++) newArray[i] = _clone(val[i]);
        return newArray;
      }
      const newObject = Object.create(Object.getPrototypeOf(val));
      seen.set(val, newObject);
      for (const key in val) {
        if (Object.prototype.hasOwnProperty.call(val, key)) newObject[key] = _clone(val[key]);
      }
      return newObject;
    };
    return _clone(value);
  }
}

export default MemCache;