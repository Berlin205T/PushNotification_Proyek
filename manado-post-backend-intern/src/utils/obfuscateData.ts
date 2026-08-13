import { promisify } from 'node:util'
import crypto from 'crypto'
import fs from 'fs'
import { config } from '../config'
import { EncryptionResult, KeyPair } from '../types/utils/obfuscateData'
import { logger } from './logger'

export class CryptoError extends Error {
    constructor(message: string) {
        super(message)
        this.name = 'CryptoError'
    }
}

export class TamperError extends CryptoError {
    constructor() {
        super('gagal pas cek integritas data - ada yang kore-kore tu data ato salah pake key')
        this.name = 'TamperError'
    }
}

// helpers

/**
 * ekstrak pesan error dari error tipe unknown.
 * @param error tu error yang tipe `unknown`.
 * @returns pesan error - bentuk string.
 */
export const getErrorMessage = (error: unknown) => (error instanceof Error) ? error.message : String(error)

// utils

/**
 * se kosong buffer dari RAM.
 * @param buffer buffer yang mo se kosong.
 */
export const secureZeroBuffer = (buffer: Buffer) => {
    if (!buffer || buffer.length === 0)
        return;

    try {
        buffer.fill(0)
    } catch (error) {
        logger.warn({ err: error }, 'gagal se bersih buffer. ')
    }
}

/**
 * verifikasi panjang deng format kata sandi.
 * @param passphrase kata sandi yang mo verifikasi.
 */
export const validatePassphrase = (passphrase: string) => {
    if (!passphrase || typeof passphrase !== 'string')
        throw new CryptoError('Passphrase mesti string berisi')

    if (passphrase.length < config.menaraBabel.config.passphraseMinLength)
        throw new CryptoError(`Passphrase paling nda mesti sepanjang ${config.menaraBabel.config.passphraseMinLength}`)
}

// core

/**
 * generate keyPair RSA baru kong simpan jadi file,
 * depe privateKey ta enkripsi ulang dengan kata sandi.
 * 
 * @param filePath path for mo simpan keyPair yang da generate.
 * @param passphrase kata sandi for mo lindungi privateKey.
 */
export const generateAndSaveKeys = async (filePath: string, passphrase: string): Promise<void> => {
    const obfsConfig = config.menaraBabel.config
    validatePassphrase(passphrase)

    if (!filePath || typeof filePath !== 'string')
        throw new CryptoError('filePath mesti string berisi')

    try {
        const generateKeyPair = promisify(crypto.generateKeyPair)

        const { publicKey, privateKey } = await generateKeyPair(obfsConfig.asymmetric.algorithm, {
            modulusLength: obfsConfig.asymmetric.modulusLength,
            publicKeyEncoding: obfsConfig.asymmetric.publicKeyEncoding,
            privateKeyEncoding: {
                ...obfsConfig.asymmetric.privateKeyEncoding,
                passphrase,
            }
        })

        const keyPair: KeyPair = { publicKey, privateKey }
        const keyData = JSON.stringify(keyPair, null, 2)

        await fs.promises.writeFile(filePath, keyData, { encoding: 'utf8', mode: 0o600 })
    } catch (error) {
        throw new CryptoError(`gagal generate ato simpan key pair: ${getErrorMessage(error)}`)
    }
}

/**
 * enkripsi teks/string pake publicKey.
 * 
 * @param data data yang mo enkripsi.
 * @param publicKey publicKey, format PEM.
 * @param aad (nda harus) "Additional Authenticated Data". data yang nda ta enkripsi, mar data ini
 * kase konteks seputar tu data yang torang enkripsi, pas dekripsi ini ja pake for cek integritas.
 * @returns Promise, nanti tunggu mo dapa depe hasil enkripsi
 */
export const encrypt = async (data: string, publicKey: string, aad?: string): Promise<EncryptionResult> => {
    const obfsConfig = config.menaraBabel.config
    if (!data || !publicKey)
        throw new CryptoError('parameter data deng publicKey mesti ada')

    let symmetricKey: Buffer | null = null

    try {
        symmetricKey = crypto.randomBytes(32)
        const iv = crypto.randomBytes(obfsConfig.ivLength)

        const cipher = crypto.createCipheriv(obfsConfig.symmetricAlgorithm, symmetricKey, iv)
        if (aad)
            cipher.setAAD(Buffer.from(aad, 'utf8'))
        const encryptedData = Buffer.concat([cipher.update(data, 'utf8'), cipher.final()])
        const authTag = cipher.getAuthTag()

        const encryptedKey = crypto.publicEncrypt(
            {
                key: publicKey,
                padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
                oaepHash: 'sha256'
            },
            symmetricKey
        )

        return {
            encryptedData: encryptedData.toString('hex'),
            encryptedKey: encryptedKey.toString('base64'),
            iv: iv.toString('base64'),
            authTag: authTag.toString('base64'),
            aad,
            algorithm: obfsConfig.symmetricAlgorithm,
            version: '1.0',
        }
    } catch (error) {
        throw new CryptoError(`gagal enkripsi data: ${getErrorMessage(error)}`)
    } finally {
        if (symmetricKey)
            secureZeroBuffer(symmetricKey)
    }
}

/**
 * dekripsi paket data terenkripsi pake privateKey.
 * 
 * @param encryptedPackage paket data terenkripsi deng samua yang diperlukan for mo dekripsi itu data.
 * @param privateKey privateKey, format PEM.
 * @param passphrase kata sandi privateKey.
 * @returns Promise, nanti tunggu depe hasil dekripsi, cuma tu string.
 */
export const decrypt = async (encryptedPackage: EncryptionResult, privateKey: string, passphrase: string): Promise<string> => {
    const obfsConfig = config.menaraBabel.config
    const { encryptedData, encryptedKey, iv, authTag, aad } = encryptedPackage
    if (!encryptedData || !encryptedKey || !iv || !authTag)
        throw new CryptoError('paket data terenkripsi nda lengkap')

    let symmetricKey: Buffer | null = null
    try {
        symmetricKey = crypto.privateDecrypt(
            {
                key: privateKey,
                passphrase,
                padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
                oaepHash: 'sha256',
            },
            Buffer.from(encryptedKey, 'base64')
        )

        const ivBuffer = Buffer.from(iv, 'base64')
        const authTagBuffer = Buffer.from(authTag, 'base64')
        const encryptedDataBuffer = Buffer.from(encryptedData, 'hex')

        const decipher = crypto.createDecipheriv(obfsConfig.symmetricAlgorithm, symmetricKey, ivBuffer)
        decipher.setAuthTag(authTagBuffer)
        if (aad)
            decipher.setAAD(Buffer.from(aad, 'utf8'))
        const decryptedData = Buffer.concat([decipher.update(encryptedDataBuffer), decipher.final()])

        return decryptedData.toString('utf8')
    } catch (error) {
        if (error instanceof Error &&
            (error.message.includes('bad decrypt') || error.message.includes('Unsupported state')))
            throw new TamperError()

        throw new CryptoError(`gagal dekripsi data: ${getErrorMessage(error)}`)
    } finally {
        if (symmetricKey)
            secureZeroBuffer(symmetricKey)
    }
}
