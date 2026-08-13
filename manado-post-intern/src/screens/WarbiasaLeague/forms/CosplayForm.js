// @ts-check
import { useEffect, useState } from "react"
import { Text, TouchableOpacity, View } from "react-native"
import { launchImageLibrary } from "react-native-image-picker"
import { IcCalendarGrey, theme } from "../../../assets"
import { FormInput } from "../components"
import FormInputButton from "../components/FormInputButton"
import JenisKelaminForm from "./components/JenisKelaminForm"
import TempatTanggalLahirForm from "./components/TempatTanggalLahirForm"
/** @typedef {import("../screens/RegisterForm").CosplayFormRecord} CosplayFormRecord  */

/**
 * @param {{ 
 *  eventType: string, 
 *  setModal: React.Dispatch<React.SetStateAction<React.JSX.Element>>, 
 *  showModal: () => void, 
 *  hideModal: () => void, 
 *  canSubmit: boolean, 
 *  setCanSubmit: React.Dispatch<React.SetStateAction<boolean>>, 
 *  handleSaveForm: (formData: any, eventType: string, editedForm?: import("../../../routes").SubmissionData) => void, 
 *  isEditing: boolean,
 *  editingSubmissionData?: import("../../../routes").SubmissionData
 * }} Props 
 */
const CosplayForm = ({
    eventType,
    setModal,
    showModal,
    hideModal,
    canSubmit,
    setCanSubmit,
    handleSaveForm,
    isEditing,
    editingSubmissionData
}) => {
    /** @type {CosplayFormRecord | undefined} */
    const eFormData = editingSubmissionData?.formData

    const [namaLengkap, setNamaLengkap] = useState(isEditing && eFormData?.namaLengkap || '')
    const [jenisKelamin, setJenisKelamin] = useState(isEditing && eFormData?.jenisKelamin || '')
    const [tempatTanggalLahir, setTempatTanggalLahir] = useState(isEditing && eFormData?.tempatTanggalLahir || '')
    const [nomorWhatsapp, setNomorWhatsapp] = useState(isEditing && eFormData?.nomorWhatsapp || '')
    const [instagram, setInstagram] = useState(isEditing && eFormData?.instagram || '')
    const [karakterApaYangDiCosplay, setKarakterApaYangDiCosplay] = useState(isEditing && eFormData?.karakterApaYangDiCosplay || '')
    const [karakterDariSeriesApa, setKarakterDariSeriesApa] = useState(isEditing && eFormData?.karakterDariSeriesApa || '')
    const [fotoReferensiKarakterPhotoUrl, setFotoReferensiKarakterPhotoUrl] = useState(isEditing && eFormData?.fotoReferensiKarakterPhotoUrl || '')
    const [fotoCosplayerPhotoUrl, setFotoCosplayerPhotoUrl] = useState(isEditing && eFormData?.fotoCosplayerPhotoUrl || '')

    const [namaLengkapValid, setNamaLengkapValid] = useState(isEditing)
    const [jenisKelaminValid, setJenisKelaminValid] = useState(isEditing)
    const [tempatTanggalLahirValid, setTempatTanggalLahirValid] = useState(isEditing)
    const [nomorWhatsappValid, setNomorWhatsappValid] = useState(isEditing)
    const [instagramValid, setInstagramValid] = useState(isEditing)
    const [karakterApaYangDiCosplayValid, setKarakterApaYangDiCosplayValid] = useState(isEditing)
    const [karakterDariSeriesApaValid, setKarakterDariSeriesApaValid] = useState(isEditing)
    const [fotoReferensiKarakterPhotoUrlValid, setFotoReferensiKarakterPhotoUrlValid] = useState(isEditing)
    const [fotoCosplayerPhotoUrlValid, setFotoCosplayerPhotoUrlValid] = useState(isEditing)

    /** @param {(data: any) => void} onModalInputComplete */
    const onJenisKelaminFormPressed = onModalInputComplete => {
        setModal(() => <JenisKelaminForm
            {...{ onModalInputComplete, hideModal }}
        />)

        showModal()
    }

    /** @param {(data: any) => void} onModalInputComplete */
    const onTempatTanggalLahirFormPressed = onModalInputComplete => {
        setModal(() => <TempatTanggalLahirForm
            onModalInputComplete={data => {
                onModalInputComplete(data)
                hideModal()
            }}
        />)

        showModal()
    }


    /** @param {(data: any) => void} onModalInputComplete */
    const onImagePickerPressed = onModalInputComplete => {
        /** @type {import('react-native-image-picker').ImageLibraryOptions} */
        const options = {
            mediaType: 'photo',
            quality: 0.7,
            maxWidth: 1920, maxHeight: 1920,
        }

        launchImageLibrary(options, response => {
            if (response.didCancel) {
                console.warn('[WarbiasaLeague/forms/CosplayForm] onImagePickerPressed: cancelled by user')
                return
            }

            if (response.errorCode) {
                console.error('[WarbiasaLeague/forms/CosplayForm] onImagePickerPressed: errorcode:',
                    response.errorCode, 'message:', response.errorMessage)
                return
            }

            if (!response.assets) {
                console.error('[WarbiasaLeague/forms/CosplayForm] onImagePickerPressed: user picked something ' +
                    'but callback returned undefined')
                return
            }

            if (response.assets.length < 1) {
                console.error('[WarbiasaLeague/forms/CosplayForm] onImagePickerPressed: user picked something ' +
                    'but callback returned empty asset array')
                return
            }

            onModalInputComplete(response.assets[0].uri)
        })
    }

    useEffect(() => {
        if (
            namaLengkapValid &&
            jenisKelaminValid &&
            tempatTanggalLahirValid &&
            nomorWhatsappValid &&
            instagramValid &&
            karakterApaYangDiCosplayValid &&
            karakterDariSeriesApaValid &&
            fotoReferensiKarakterPhotoUrlValid &&
            fotoCosplayerPhotoUrlValid
        ) {
            if (!canSubmit)
                setCanSubmit(true)
        } else {
            if (canSubmit)
                setCanSubmit(false)
        }
    }, [
        namaLengkapValid,
        jenisKelaminValid,
        tempatTanggalLahirValid,
        nomorWhatsappValid,
        instagramValid,
        karakterApaYangDiCosplayValid,
        karakterDariSeriesApaValid,
        fotoReferensiKarakterPhotoUrlValid,
        fotoCosplayerPhotoUrlValid,
    ])

    const localHandleSaveForm = () => {
        //final data transformation, trimming, phone number formatting, etc
        let nomorWa = nomorWhatsapp.trim()
        nomorWa = '0' + (nomorWa[0] === '0' ? nomorWa.substring(1) : nomorWa)
        let ig = instagram.trim()
        ig = '@' + (ig[0] === '@' ? ig.substring(1) : ig)

        handleSaveForm(
            /** @type {CosplayFormRecord} */
            ({
                namaLengkap: namaLengkap.trim(),
                jenisKelamin,
                tempatTanggalLahir,
                nomorWhatsapp: nomorWa,
                instagram: ig,
                karakterApaYangDiCosplay,
                karakterDariSeriesApa,
                fotoReferensiKarakterPhotoUrl,
                fotoCosplayerPhotoUrl,
            }),
            eventType,
            isEditing && editingSubmissionData || undefined
        )
    }

    return (<View>
        <View style={{ marginHorizontal: 18, }}>
            {[
                {
                    title: 'Nama Lengkap',
                    value: namaLengkap,
                    setValue: setNamaLengkap,
                    placeholder: 'Nama anda (eg. Jaston Satpam)',
                    type: 'text',
                    validationCallback: (/** @type {string} */text) => text.trim().length > 1 && text.trim().length < 64 && !text.match(/[^\x20-\x7E]/g),
                    setValid: setNamaLengkapValid,
                },
                // {
                //     title: 'Sekolah',
                //     value: sekolah,
                //     setValue: setSekolah,
                //     placeholder: 'Nama Sekolah (eg. SMA NEGERI 1 BUOL)',
                //     type: 'text',
                //     validationCallback: (/** @type {string} */text) => text.trim().length > 1 && text.trim().length < 32,
                //     setValid: setSekolahValid
                // },
            ].map((el, idx) => <View key={idx}>
                <FormInput
                    title={el.title}
                    placeholder={el.placeholder}
                    value={el.value}
                    setValue={el.setValue}
                    validationCallback={el.validationCallback}
                    setValid={el.setValid}
                />
            </View>)}


            <View style={{ flexDirection: "row" }}>
                <FormInputButton
                    containerStyles={{ marginRight: 15, width: 150, }}
                    title="Jenis Kelamin   "
                    placeholder="L / P"
                    onPress={onModalInputComplete => onJenisKelaminFormPressed(onModalInputComplete)}
                    value={jenisKelamin}
                    setValue={setJenisKelamin}
                    validationCallback={data => data === 'Laki-laki' || data === 'Perempuan'}
                    setValid={setJenisKelaminValid}
                    SuffixComponent={<Text style={{
                        backgroundColor: '#CADFEB',
                        fontFamily: theme.fonts.inter.regular,
                        fontSize: 12,
                        textAlignVertical: 'center',
                        color: '#617D97',
                        borderRadius: 8,
                        paddingHorizontal: 7,
                        margin: 5,
                    }}>▼</Text>}
                />
                <FormInputButton
                    containerStyles={{ flex: 1, }}
                    title="TTL"
                    placeholder="Isi Tempat & Tanggal Lahir"
                    onPress={onModalInputComplete => onTempatTanggalLahirFormPressed(onModalInputComplete)}
                    value={tempatTanggalLahir}
                    setValue={setTempatTanggalLahir}
                    validationCallback={(/** @type {string} */ data) => {
                        const splitIndex = data.lastIndexOf(',')

                        if (splitIndex === -1)
                            return false

                        const split = [data.substring(0, splitIndex), data.substring(splitIndex + 1)]
                        const tempat = split[0]
                        const tempatLength = tempat.trim().length
                        const tanggalLahir = split[1].trim()

                        if (tempatLength < 1 || tempatLength > 32)
                            return false

                        if (tempat === 'tanpa tempat')
                            return false

                        if (tempat.match(/[^\x20-\x7E]/g))
                            return false

                        if (tanggalLahir === 'tanpa tanggal')
                            return false

                        return true
                    }}
                    setValid={setTempatTanggalLahirValid}
                    SuffixComponent={<IcCalendarGrey style={{ marginRight: 7 }} />}
                />
            </View>

            {[
                {
                    title: 'Nomor WA',
                    value: nomorWhatsapp,
                    setValue: setNomorWhatsapp,
                    placeholder: '--------------',
                    type: 'text',
                    validationCallback: (/** @type {string} */text) => {
                        const length = text.trim().length

                        if (length < 1 || length > 24)
                            return false

                        return !/\D/.test(text);
                    },
                    setValid: setNomorWhatsappValid,
                    prefixComponent: <Text style={{
                        fontFamily: theme.fonts.inter.bold,
                        color: '#617D97',
                        marginLeft: 15,
                    }}>
                        +62
                    </Text>,
                    suffixComponent: undefined,
                    textBoxStyle: { flex: 1, }
                },
                {
                    title: 'Instagram',
                    value: instagram,
                    setValue: setInstagram,
                    placeholder: 'jaston',
                    type: 'text',
                    validationCallback: (/** @type {string} */text) =>
                        text.trim().length > 1 && text.trim().length < 24 && !text.match(/[^\x20-\x7E]/g)
                    ,
                    setValid: setInstagramValid,
                    prefixComponent: <Text style={{
                        fontFamily: theme.fonts.inter.bold,
                        color: '#617D97',
                        marginLeft: 15,
                    }}>
                        @
                    </Text>,
                    suffixComponent: undefined,
                    textBoxStyle: { flex: 1, }
                },
                // {
                //     title: 'Tinggi Badan',
                //     value: tinggiBadan,
                //     setValue: setTinggiBadan,
                //     placeholder: '170',
                //     type: 'text',
                //     validationCallback: (/** @type {string} */text) => {
                //         const length = text.trim().length

                //         if (length < 1 || length > 3)
                //             return false

                //         if (/\D/.test(text.trim()))
                //             return false

                //         if (isNaN(Number(text.trim())))
                //             return false

                //         return true;
                //     },
                //     setValid: setTinggiBadanValid,
                //     prefixComponent: undefined,
                //     suffixComponent: <Text style={{
                //         fontFamily: theme.fonts.inter.bold,
                //         color: '#617D97',
                //         marginRight: 15,
                //     }}>
                //         cm
                //     </Text>,
                //     textBoxStyle: { width: 150 }
                // },
                // {
                //     title: 'Berat Badan',
                //     value: beratBadan,
                //     setValue: setBeratBadan,
                //     placeholder: '170',
                //     type: 'text',
                //     validationCallback: (/** @type {string} */text) => {
                //         const length = text.trim().length

                //         if (length < 1 || length > 3)
                //             return false

                //         if (/\D/.test(text.trim()))
                //             return false

                //         if (isNaN(Number(text.trim())))
                //             return false

                //         return true;
                //     },
                //     setValid: setBeratBadanValid,
                //     prefixComponent: undefined,
                //     suffixComponent: <Text style={{
                //         fontFamily: theme.fonts.inter.bold,
                //         color: '#617D97',
                //         marginRight: 15,
                //     }}>
                //         kg
                //     </Text>,
                //     textBoxStyle: { width: 150 }
                // },
                // {
                //     title: 'Guru Pendamping',
                //     value: guruPendamping,
                //     setValue: setGuruPendamping,
                //     placeholder: 'Andreuw Lengkong',
                //     type: 'text',
                //     validationCallback: (/** @type {string} */text) => text.trim().length > 1 && text.trim().length < 24,
                //     setValid: setGuruPendampingValid,
                //     prefixComponent: undefined,
                //     suffixComponent: undefined,
                //     textBoxStyle: { flex: 1, }
                // },
            ].map((el, idx) => <View key={idx}>
                <FormInput
                    title={el.title}
                    placeholder={el.placeholder}
                    value={el.value}
                    setValue={el.setValue}
                    validationCallback={el.validationCallback}
                    setValid={el.setValid}
                    PrefixComponent={el.prefixComponent}
                    SuffixComponent={el.suffixComponent}
                    textBoxStyles={el.textBoxStyle}
                />
            </View>)}

            <View style={{ flexDirection: "row" }}>
                <View style={{ flexDirection: "column", flex: 1 }}>
                    <FormInput
                    title='Karakter Apa'
                    placeholder={'Genos'}
                    value={karakterApaYangDiCosplay}
                    setValue={setKarakterApaYangDiCosplay}
                    validationCallback={(/** @type {string} */text) =>
                        text.trim().length > 1 && text.trim().length < 24 && !text.match(/[^\x20-\x7E]/g)}
                    setValid={setKarakterApaYangDiCosplayValid}
                    textBoxStyles={{ flex: 1 }}
                />
                </View>
                <View style={{ flexDirection: "column", flex: 1, marginLeft: 8 }}>
                    <FormInput
                    title={'Dari Series'}
                    placeholder={'One Punch Man'}
                    value={karakterDariSeriesApa}
                    setValue={setKarakterDariSeriesApa}
                    validationCallback={(/** @type {string} */text) =>
                        text.trim().length > 1 && text.trim().length < 24 && !text.match(/[^\x20-\x7E]/g)}
                    setValid={setKarakterDariSeriesApaValid}
                    textBoxStyles={{ flex: 1 }}
                />
                </View>
            </View>

            <FormInputButton
                isImage
                containerStyles={{}}
                title="Foto Karakter Yang Akan Dicosplaykan"
                placeholder="Masukkan foto referensi karakter"
                onPress={onModalInputComplete => onImagePickerPressed(onModalInputComplete)}
                value={fotoReferensiKarakterPhotoUrl}
                setValue={setFotoReferensiKarakterPhotoUrl}
                validationCallback={(/** @type {string} */ data) => data.trim().length > 0}
                setValid={setFotoReferensiKarakterPhotoUrlValid}
            />

            <FormInputButton
                isImage
                containerStyles={{}}
                title="Foto Cosplay"
                placeholder="Masukkan foto saat cosplaying"
                onPress={onModalInputComplete => onImagePickerPressed(onModalInputComplete)}
                value={fotoCosplayerPhotoUrl}
                setValue={setFotoCosplayerPhotoUrl}
                validationCallback={(/** @type {string} */ data) => data.trim().length > 0}
                setValid={setFotoCosplayerPhotoUrlValid}
            />
        </View>

        <TouchableOpacity style={{
            backgroundColor: canSubmit ? theme.colors.MPBlue2 : 'rgb(127, 127, 127)',
            alignItems: 'center',
            borderRadius: 8,
            margin: 18,
        }} onPress={() => localHandleSaveForm()} disabled={!canSubmit}>
            <Text style={{
                fontFamily: theme.fonts.inter.medium,
                color: canSubmit ? 'white' : 'rgb(200, 200, 200)',
                margin: 15,
                fontSize: 18,
            }}>Simpan</Text>
        </TouchableOpacity>
    </View>)
}

export default CosplayForm