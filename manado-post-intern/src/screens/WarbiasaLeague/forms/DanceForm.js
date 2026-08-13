// @ts-check
import { useEffect, useState } from "react"
import { Text, TouchableOpacity, View } from "react-native"
import { launchImageLibrary } from "react-native-image-picker"
import { IcCalendarGrey, IcTrash, theme } from "../../../assets"
import { THROTTLE_DURATION } from "../../../utils"
import { FormInput } from "../components"
import FormInputButton from "../components/FormInputButton"
import JenisKelaminForm from "./components/JenisKelaminForm"
import KelasForm from "./components/KelasForm"
import TempatTanggalLahirForm from "./components/TempatTanggalLahirForm"
import TipeOsForm from "./components/TipeOsForm"
/** @typedef {import("../screens/RegisterForm").DanceFormRecord} DanceFormRecord */
/** @typedef {import("../screens/RegisterForm").SubFormTypeDance} SubFormTypeDance */

/** @returns {SubFormTypeDance} */
const createEmptySubFormTypeDance = () => ({
    namaLengkap: '',
    jenisKelamin: '',
    tempatTanggalLahir: '',
    kelas: -1,
    nomorWhatsapp: '',
    instagram: '',
    akteOrKkPhotoUrl: '',
    karPelOrSkBersekolahPhotoUrl: '',
})

/**
 * @param {{
 *  anggotaIdx: number,
 *  anggotaTim: SubFormTypeDance[],
 *  setAnggotaTim: React.Dispatch<React.SetStateAction<SubFormTypeDance[]>>
 *  setFormValid: React.Dispatch<React.SetStateAction<boolean[]>>,
 *  isFormValid: boolean[],
 *  setModal: React.Dispatch<React.SetStateAction<React.JSX.Element>>,
 *  showModal: () => void,
 *  hideModal: () => void,
 *  isEditing: boolean,
 * }} Props
 */
const AnggotaSubForm = ({ anggotaIdx, anggotaTim, setAnggotaTim, setFormValid, isFormValid, setModal, showModal, hideModal, isEditing }) => {
    const [namaLengkap, setNamaLengkap] = useState(anggotaTim[anggotaIdx].namaLengkap)
    const [jenisKelamin, setJenisKelamin] = useState(anggotaTim[anggotaIdx].jenisKelamin)
    const [tempatTanggalLahir, setTempatTanggalLahir] = useState(anggotaTim[anggotaIdx].tempatTanggalLahir)
    const [kelas, setKelas] = useState(anggotaTim[anggotaIdx].kelas)
    const [nomorWhatsapp, setNomorWhatsapp] = useState(anggotaTim[anggotaIdx].nomorWhatsapp)
    const [instagram, setInstagram] = useState(anggotaTim[anggotaIdx].instagram)
    // const [linkVideoPerformanceDance, setLinkVideoPerformanceDance] = useState(anggotaTim[anggotaIdx].linkVideoPerformanceDance)
    const [akteOrKkPhotoUrl, setAkteOrKkPhotoUrl] = useState(anggotaTim[anggotaIdx].akteOrKkPhotoUrl)
    const [karPelOrSkBersekolahPhotoUrl, setKarPelOrSkBersekolahPhotoUrl] = useState(anggotaTim[anggotaIdx].karPelOrSkBersekolahPhotoUrl)

    const [namaLengkapValid, setNamaLengkapValid] = useState(isEditing)
    const [jenisKelaminValid, setJenisKelaminValid] = useState(isEditing)
    const [tempatTanggalLahirValid, setTempatTanggalLahirValid] = useState(isEditing)
    const [kelasValid, setKelasValid] = useState(isEditing)
    const [nomorWhatsappValid, setNomorWhatsappValid] = useState(isEditing)
    const [instagramValid, setInstagramValid] = useState(isEditing)
    // const [linkVideoPerformanceDanceValid, setLinkVideoPerformanceDanceValid] = useState(isEditing)
    const [akteOrKkPhotoUrlValid, setAkteOrKkPhotoUrlValid] = useState(isEditing)
    const [karPelOrSkBersekolahPhotoUrlValid, setKarPelOrSkBersekolahPhotoUrlValid] = useState(isEditing)

    //this useEffect runs when any of the input changed their values
    useEffect(() => {
        if (!namaLengkapValid ||
            !jenisKelaminValid ||
            !tempatTanggalLahirValid ||
            !kelasValid ||
            !nomorWhatsappValid ||
            !instagramValid ||
            // !linkVideoPerformanceDanceValid ||
            !akteOrKkPhotoUrlValid ||
            !karPelOrSkBersekolahPhotoUrlValid)
            return

        setAnggotaTim(prevState => {
            let newAnggotaTim = [...prevState]
            newAnggotaTim[anggotaIdx] = {
                namaLengkap,
                jenisKelamin,
                tempatTanggalLahir,
                kelas,
                nomorWhatsapp,
                instagram,
                // linkVideoPerformanceDance,
                akteOrKkPhotoUrl,
                karPelOrSkBersekolahPhotoUrl,
            }

            return newAnggotaTim
        })
    }, [
        namaLengkap,
        jenisKelamin,
        tempatTanggalLahir,
        kelas,
        nomorWhatsapp,
        instagram,
        // linkVideoPerformanceDance,
        akteOrKkPhotoUrl,
        karPelOrSkBersekolahPhotoUrl,
    ])

    //this useEffect runs when any of the input changed their validity
    //
    //upon validity change, this useEffect checks if every input is valid,
    //if so, it sends signal to the parent component that the inputs from
    //this SubForm is all valid and also sends the user inputted data up
    //to the parent component.
    //
    //if one of the input became invalid, it signals the parent component
    //that the inputs from this SubForm is all invalid (we say it's ALL
    //invalid because the parent would only accept if ALL the input were
    //valid, so if some of them weren't then we don't claim validity)
    useEffect(() => {
        if (
            namaLengkapValid &&
            jenisKelaminValid &&
            tempatTanggalLahirValid &&
            kelasValid &&
            nomorWhatsappValid &&
            instagramValid &&
            // linkVideoPerformanceDanceValid &&
            akteOrKkPhotoUrlValid &&
            karPelOrSkBersekolahPhotoUrlValid
        ) {
            if (!isFormValid[anggotaIdx])
                setFormValid(prevState => {
                    let validStates = [...prevState]
                    validStates[anggotaIdx] = true

                    return validStates
                })

            setAnggotaTim(prevState => {
                let newAnggotaTim = [...prevState]
                newAnggotaTim[anggotaIdx] = {
                    namaLengkap,
                    jenisKelamin,
                    tempatTanggalLahir,
                    kelas,
                    nomorWhatsapp,
                    instagram,
                    // linkVideoPerformanceDance,
                    akteOrKkPhotoUrl,
                    karPelOrSkBersekolahPhotoUrl
                }

                return newAnggotaTim
            })

            //we force update the state on parent component after a certain
            //duration (in this case we'll use throttle duration) to catch
            //the last character typed in the last textbox interacted by the
            //user because sometimes that last character won't get stored
            //in the state
            setTimeout(() => {
                setAnggotaTim(prevState => {
                    let newAnggotaTim = [...prevState]
                    newAnggotaTim[anggotaIdx] = {
                        namaLengkap,
                        jenisKelamin,
                        tempatTanggalLahir,
                        kelas,
                        nomorWhatsapp,
                        instagram,
                        // linkVideoPerformanceDance,
                        akteOrKkPhotoUrl,
                        karPelOrSkBersekolahPhotoUrl
                    }

                    return newAnggotaTim
                })
            }, THROTTLE_DURATION)
        } else {
            if (isFormValid[anggotaIdx])
                setFormValid(prevState => {
                    let validStates = [...prevState]
                    validStates[anggotaIdx] = false

                    return validStates
                })
        }
    }, [
        namaLengkapValid,
        jenisKelaminValid,
        tempatTanggalLahirValid,
        kelasValid,
        nomorWhatsappValid,
        instagramValid,
        // linkVideoPerformanceDanceValid,
        akteOrKkPhotoUrlValid,
        karPelOrSkBersekolahPhotoUrlValid
    ])

    /** @param {(data: any) => void} onModalInputComplete */
    const onTipeOsPressed = onModalInputComplete => {
        setModal(() => <TipeOsForm
            onModalInputComplete={tipeOs => {
                onModalInputComplete(tipeOs)
                hideModal()
            }}
        />)

        showModal()
    }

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
    const onKelasPressed = onModalInputComplete => {
        setModal(() => <KelasForm
            onModalInputComplete={kelas => {
                onModalInputComplete(kelas)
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
                console.warn('[WarbiasaLeague/forms/DanceForm] onImagePickerPressed: cancelled by user')
                return
            }

            if (response.errorCode) {
                console.error('[WarbiasaLeague/forms/DanceForm] onImagePickerPressed: errorcode:',
                    response.errorCode, 'message:', response.errorMessage)
                return
            }

            if (!response.assets) {
                console.error('[WarbiasaLeague/forms/DanceForm] onImagePickerPressed: user picked something ' +
                    'but callback returned undefined')
                return
            }

            if (response.assets.length < 1) {
                console.error('[WarbiasaLeague/forms/DanceForm] onImagePickerPressed: user picked something ' +
                    'but callback returned empty asset array')
                return
            }

            onModalInputComplete(response.assets[0].uri)
        })
    }

    return (<View style={{ marginHorizontal: 18, }}>
        <FormInput
            title="Nama Lengkap:"
            placeholder="Nama anda (eg. Jasson Sthatam)"
            value={namaLengkap}
            setValue={setNamaLengkap}
            validationCallback={text => text.trim().length > 1 && text.trim().length < 64 && !text.match(/[^\x20-\x7E]/g)}
            setValid={setNamaLengkapValid}
        />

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

        <FormInputButton
            containerStyles={{ width: 150 }}
            title="Kelas"
            placeholder="Isi Kelas"
            onPress={onModalInputComplete => onKelasPressed(onModalInputComplete)}
            value={kelas}
            setValue={setKelas}
            validationCallback={data => data !== -1}
            setValid={setKelasValid}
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

        <FormInput
            title="Nomor WA:"
            placeholder="----------"
            value={nomorWhatsapp}
            setValue={setNomorWhatsapp}
            validationCallback={text => {
                const length = text.trim().length

                if (length < 1 || length > 24)
                    return false

                return !/\D/.test(text);
            }}
            PrefixComponent={
                <Text style={{
                    fontFamily: theme.fonts.inter.bold,
                    color: '#617D97',
                    marginLeft: 15,
                }}>
                    +62
                </Text>
            }
            setValid={setNomorWhatsappValid}
        />

        <FormInput
            title="Instagram:"
            placeholder="jasson"
            value={instagram}
            setValue={setInstagram}
            validationCallback={text => text.trim().length > 1 && text.trim().length < 24 && !text.match(/[^\x20-\x7E]/g)}
            PrefixComponent={
                <Text style={{
                    fontFamily: theme.fonts.inter.bold,
                    color: '#617D97',
                    marginLeft: 15,
                }}>
                    @
                </Text>
            }
            setValid={setInstagramValid}
        />

        <FormInputButton
            isImage
            containerStyles={{}}
            title="Akte / Kartu Keluarga"
            placeholder="Masukkan foto dokumen"
            onPress={onModalInputComplete => onImagePickerPressed(onModalInputComplete)}
            value={akteOrKkPhotoUrl}
            setValue={setAkteOrKkPhotoUrl}
            validationCallback={(/** @type {string} */ data) => data.trim().length > 0}
            setValid={setAkteOrKkPhotoUrlValid}
        />

        <FormInputButton
            isImage
            containerStyles={{}}
            title="Kartu Pelajar / Surat Keterangan Sedang Bersekolah"
            placeholder="Masukkan foto dokumen"
            onPress={onModalInputComplete => onImagePickerPressed(onModalInputComplete)}
            value={karPelOrSkBersekolahPhotoUrl}
            setValue={setKarPelOrSkBersekolahPhotoUrl}
            validationCallback={(/** @type {string} */ data) => data.trim().length > 0}
            setValid={setKarPelOrSkBersekolahPhotoUrlValid}
        />
    </View>)
}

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
const DanceForm = ({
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
    /** @type {DanceFormRecord | undefined} */
    const eFormData = editingSubmissionData?.formData
    const [sekolah, setSekolah] = useState(isEditing ? eFormData?.sekolah || '' : '')
    const [namaTim, setNamaTim] = useState(isEditing ? eFormData?.namaTim || '' : '')
    const [guruPendamping, setGuruPendamping] = useState(isEditing ? eFormData?.guruPendamping || '' : '')
    const [linkVideoPerformanceDance, setLinkVideoPerformanceDance] = useState(isEditing ? eFormData?.linkVideoPerformanceDance || '' : '')

    const [sekolahValid, setSekolahValid] = useState(isEditing ? true : false)
    const [namaTimValid, setNamaTimValid] = useState(isEditing ? true : false)
    const [guruPendampingValid, setGuruPendampingValid] = useState(isEditing ? true : false)
    const [linkVideoPerformanceDanceValid, setLinkVideoPerformanceDanceValid] = useState(isEditing ? true : false)
    const [anggotaTim, setAnggotaTim] = useState(
        isEditing ?
            (eFormData?.anggotaTim.filter(el => el.kelas !== -1) || [createEmptySubFormTypeDance()]) :
            [createEmptySubFormTypeDance()]
    )
    const [anggotaTimValid, setAnggotaTimValid] = useState(
        isEditing ?
            (eFormData?.anggotaTim.filter(el => el.kelas !== -1).map(el => true) || [false]) :
            [false]
    )
    const [jumlahAnggotaTim, setJumlahAnggotaTim] = useState(
        isEditing ?
            (eFormData?.anggotaTim.filter(el => el.kelas !== -1).length || 1) :
            1
    )

    useEffect(() => {
        if (sekolahValid && namaTimValid && guruPendampingValid && linkVideoPerformanceDanceValid && anggotaTimValid.filter(el => el === false).length === 0) {
            if (!canSubmit)
                setCanSubmit(true)
        } else {
            if (canSubmit)
                setCanSubmit(false)
        }
    }, [sekolahValid, namaTimValid, guruPendampingValid, linkVideoPerformanceDanceValid, anggotaTimValid])

    const handleTeamAddition = () => {
        if (jumlahAnggotaTim >= 8)
            return

        setJumlahAnggotaTim(prevState => prevState + 1)
        setAnggotaTim(prevState => [...prevState, createEmptySubFormTypeDance()])
        setAnggotaTimValid(prevState => [...prevState, false])
    }

    const handleTeamSubtraction = () => {
        if (jumlahAnggotaTim <= 1)
            return

        setJumlahAnggotaTim(prevState => prevState - 1)
        setAnggotaTim(prevState => {
            const newState = [...prevState]
            newState.pop()

            return newState
        })
        setAnggotaTimValid(prevState => {
            const newState = [...prevState]
            newState.pop()

            return newState
        })
    }

    const localHandleSaveForm = () => {
        let tempAnggotaTim = [...anggotaTim]

        //final data transformation, trimming, phone number formatting, etc
        tempAnggotaTim = tempAnggotaTim.map(el => {
            const namaLengkap = el.namaLengkap.trim()
            let nomorWhatsapp = el.nomorWhatsapp.trim()
            nomorWhatsapp = '0' + (nomorWhatsapp[0] === '0' ? nomorWhatsapp.substring(1) : nomorWhatsapp)
            let instagram = el.instagram.trim()
            instagram = '@' + (instagram[0] === '@' ? instagram.substring(1) : instagram)

            return ({
                namaLengkap,
                jenisKelamin: el.jenisKelamin,
                tempatTanggalLahir: el.tempatTanggalLahir,
                kelas: el.kelas,
                nomorWhatsapp,
                instagram,
                akteOrKkPhotoUrl: el.akteOrKkPhotoUrl,
                karPelOrSkBersekolahPhotoUrl: el.karPelOrSkBersekolahPhotoUrl
            })
        })

        while (tempAnggotaTim.length < 8) {
            //we fill the members to the max amount (8) so that later the 'Firebase -> Google Sheet' import tool
            //won't crash due to differing size of column for each form submisison
            tempAnggotaTim.push(createEmptySubFormTypeDance())
        }

        handleSaveForm(
            /** @type {DanceFormRecord} */
            ({
                namaTim: namaTim.trim(),
                sekolah: sekolah.trim(),
                guruPendamping: guruPendamping.trim(),
                linkVideoPerformanceDance: linkVideoPerformanceDance.trim(),
                anggotaTim: tempAnggotaTim,
            }),
            eventType,
            isEditing ? editingSubmissionData : undefined
        )
    }

    return (<View>
        <View style={{
            backgroundColor: '#E8FCFF',
            padding: 15,
            marginHorizontal: 18,
            borderRadius: 8,
        }}>
            {[
                {
                    title: 'Sekolah',
                    value: sekolah,
                    setValue: setSekolah,
                    placeholder: 'Nama Sekolah (eg. SMA NEGERI 1 BUOL)',
                    type: 'text',
                    validationCallback: (/** @type {string} */text) => text.trim().length > 1 && text.trim().length < 64 && !text.match(/[^\x20-\x7E]/g),
                    setValid: setSekolahValid
                },
                {
                    title: 'Nama Tim',
                    value: namaTim,
                    setValue: setNamaTim,
                    placeholder: 'Tim Ketche',
                    type: 'text',
                    validationCallback: (/** @type {string} */text) => text.trim().length > 1 && text.trim().length < 64 && !text.match(/[^\x20-\x7E]/g),
                    setValid: setNamaTimValid,
                },
                {
                    title: 'Guru Pendamping',
                    value: guruPendamping,
                    setValue: setGuruPendamping,
                    placeholder: 'Andreuw Lengkong',
                    type: 'text',
                    validationCallback: (/** @type {string} */text) => text.trim().length > 1 && text.trim().length < 64 && !text.match(/[^\x20-\x7E]/g),
                    setValid: setGuruPendampingValid
                },
                {
                    title: 'Link Video Dance Performance',
                    value: linkVideoPerformanceDance,
                    setValue: setLinkVideoPerformanceDance,
                    placeholder: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
                    type: 'text',
                    validationCallback: (/** @type {string} */text) => text.trim().length > 1 && text.trim().length < 64 && !text.match(/[^\x20-\x7E]/g),
                    setValid: setLinkVideoPerformanceDanceValid
                }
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
        </View>
        {
            [...Array(jumlahAnggotaTim)].map((el, idx, arr) => <View key={idx}>
                <View style={{ flexDirection: 'row' }}>
                    <View style={{ flex: 1 }} />
                    <Text style={{
                        fontFamily: theme.fonts.inter.bold,
                        fontSize: 16,
                        color: '#617D97',
                        textAlign: 'center',
                        marginVertical: 15,
                    }}>ANGGOTA {idx + 1}</Text>
                    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
                        <View style={{ flex: 1 }} />
                        {
                            idx === arr.length - 1 && idx !== 0 &&
                            <TouchableOpacity
                                style={{ marginRight: 25, padding: 10 }}
                                onPress={() => handleTeamSubtraction()}
                            >
                                <IcTrash width={25} height={25} color={'red'} />
                            </TouchableOpacity>
                        }
                    </View>
                </View>

                <AnggotaSubForm
                    anggotaIdx={idx}
                    anggotaTim={anggotaTim}
                    setAnggotaTim={setAnggotaTim}
                    isFormValid={anggotaTimValid}
                    setFormValid={setAnggotaTimValid}
                    {...{ setModal, showModal, hideModal, isEditing }}
                />

                <View style={{ height: 16, backgroundColor: '#EDEDED', marginHorizontal: 18, borderRadius: 8, }} />
            </View>)
        }

        <TouchableOpacity style={{
            backgroundColor: jumlahAnggotaTim < 8 ? theme.colors.MPBlue2 : 'rgb(127, 127, 127)',
            alignItems: 'center',
            borderRadius: 8,
            margin: 18,
        }} onPress={() => handleTeamAddition()} disabled={jumlahAnggotaTim >= 8}>
            <Text style={{
                fontFamily: theme.fonts.inter.medium,
                color: canSubmit ? 'white' : 'rgb(200, 200, 200)',
                margin: 15,
                fontSize: 18,
            }}>+</Text>
        </TouchableOpacity>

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

export default DanceForm