export interface KeyPair {
    publicKey: string;
    privateKey: string;
}

/**
 * Dorang return setelah pangge obfuscateData.encrypt(), 
 * ini so siap mo taru di public database kalo perlu.
 */
export interface EncryptionResult {
    /**
     * data yang so ta enkripsi simetrik.
     */
    encryptedData: string;
    /**
     * key yang mo pake for mo dekripsi `encryptedData`.
     * mar ini key juga ta enkripsi, jadi mesti decrypt
     * dulu ini key pake privateKey, baru bole pake.
     */
    encryptedKey: string;
    /**
     * parameter khusus for AES.
     */
    iv: string;
    /**
     * parameter khusus for mo cek integritas.
     */
    authTag: string;
    /**
     * konteks dari ini data. Associated Authenticated Data.
     */
    aad?: string;
    /**
     * algo yang da pake for enkripsi simetrik.
     */
    algorithm: string;
    /**
     * versi konfigurasi pas da enkripsi.
     */
    version: string;
}