// @ts-check
import { Dimensions } from 'react-native';

/**
 * receive percent in string format as a params (ex: '10%')
 */
/** @param {string} percent */
export const screenHeightPercentage = percent => {
  return Dimensions.get('window').height * (parseFloat(percent) / 100.0);
};

/**
 * screen width value
 */
/** @param {string?} percent */
export const screenWidth = (percent = null) => {
  if (percent) {
    return Dimensions.get('window').width * (parseFloat(percent) / 100.0);
  }
  return Dimensions.get('window').width;
};

export const isSlimScreen = () => {
  return screenWidth() < 380;
};


/**
 * @param {number} length length of the generated random string
 * 
 * returns an alphanumeric random string
 * 
 * `code generated with Google Gemini`
 */
export const generateRandomAlphanumeric = (length = 4) => {
  const alphanumericChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';

  for (let i = 0; i < length; i++)
    result += alphanumericChars.charAt(Math.floor(Math.random() * alphanumericChars.length));

  return result;
}

/**
 * @param {string} name
 * 
 * retuns a string of person name and it's initial three letter of each name
 * ```
 * "MerryHeater" => "MerHea"
 * "JohanesDoener" => "JohDoe"
 * ``` 
 */
export const nameIntoInitialsThreeCharacters = name => {
  if (name.replace(/[^\x20-\x7E]/g, '').trim().length < 1)
    return ""
  if (name.replace(/[^\x20-\x7E]/g, '').trim().length < 4)
    return name.split(' ').join('').replace(/[^\x20-\x7E]/g, '')

  return name.split(' ').map(x => x.substring(0, 3)).join('').replace(/[^\x20-\x7E]/g, '')
}

/** @param {number} timestamp */
export const getTimeAgo = timestamp => {
  const now = Date.now();
  const timeDifference = now - timestamp;

  const seconds = Math.floor(timeDifference / 1000);
  const minutes = Math.floor(timeDifference / (1000 * 60));
  const hours = Math.floor(timeDifference / (1000 * 60 * 60));
  const days = Math.floor(timeDifference / (1000 * 60 * 60 * 24));

  if (seconds < 10) {
    return 'Baru saja';
  } else if (seconds < 60) {
    return `${seconds} detik yang lalu`;
  } else if (minutes < 60) {
    return `${minutes} menit yang lalu`;
  } else if (hours < 24) {
    return `${hours} jam yang lalu`;
  } else {
    return `${days} hari yang lalu`;
  }
};

/**
 * @param {{[key: string]: any} | any} value 
 * @param {string?} currentKey
 * @param {string[]?} keyPath
 * @returns {({path: string[], value: string})[]}
 */
export const deepGetPhotoUrls = (value, currentKey, keyPath) => {
  if (typeof value !== 'object') {
    if (typeof value !== 'string')
      return []

    if (!keyPath)
      return []

    if (!currentKey)
      return []

    if (!currentKey.includes('PhotoUrl'))
      return []

    return [{ path: [...keyPath, currentKey], value: value }]
  } else {
    /** @type {{[key: string]: any}} */
    const objVal = value
    const newKeyPath = keyPath ? [...keyPath, currentKey || ''] : currentKey ? [currentKey] : []

    return Object.keys(objVal).flatMap(key => deepGetPhotoUrls(objVal[key], key, newKeyPath))
  }
}

/**
 * @param {string} value
 * @param {string[]} path
 * @param {{[key: string]: any}} obj
 */
export const deepSetPhotoUrls = (value, path, obj) => {
  if (path.length === 1) {
    obj[path[0]] = value;

    return;
  } else {
    const currentKey = path[0];
    const remainingPath = path.slice(1);

    deepSetPhotoUrls(value, remainingPath, obj[currentKey]);
  }
};

/**
 * @description filter out any fields that is the same, and retains anything that
 * is different (modified or added)
 * @template {object} T
 * @param {T} base - original object to compare against
 * @param {T} current - modified object containing potential changes
 */
export const getDelta = (base, current) => {
  /** @type {Partial<T>} */
  const delta = {}

  for (const key in current) {
    if (Object.prototype.hasOwnProperty.call(current, key)) {
      const baseVal = base[key]
      const currVal = current[key]

      if (
        typeof currVal === 'object' && currVal !== null &&
        typeof baseVal === 'object' && baseVal !== null &&
        !Array.isArray(currVal)
      ) {
        const recursiveDelta = getDelta(baseVal, currVal)

        if (Object.keys(recursiveDelta).length > 0)
          delta[key] = /** @type {any} */ (recursiveDelta)
      }
      else if (baseVal !== currVal)
        delta[key] = currVal

    }
  }

  return delta
}

/** 
 * @template {any[]} T 
 * @param {T} array
 */

export function shuffle(array) {
  // Create a shallow copy to prevent modifying the original array
  const shuffled = [...array]; 
  
  for (let i = shuffled.length - 1; i > 0; i--) {
    // Generate a random index from 0 to i
    const j = Math.floor(Math.random() * (i + 1));
    
    // Swap elements using destructuring assignment
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  
  return shuffled;
}

export const THROTTLE_DURATION = 50;
export const BACKEND_BASE_URL = 'https://mpdigital.id:8080'
export const BACKEND_API_BASE_URL = `${BACKEND_BASE_URL}/api/v1`