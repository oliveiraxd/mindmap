import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, getDoc, collection, getDocs } from 'firebase/firestore';

// Placeholder config - User would replace this
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_AUTH_DOMAIN",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_STORAGE_BUCKET",
    messagingSenderId: "YOUR_SENDER_ID",
    appId: "YOUR_APP_ID"
};

// Initialize Firebase (wrapped in try-catch to avoid crashing if config is invalid)
let db;
try {
    const app = initializeApp(firebaseConfig);
    db = getFirestore(app);
} catch (e) {
    console.warn("Firebase not initialized (missing config). Using LocalStorage only.");
}

const LOCAL_STORAGE_INDEX_KEY = 'mindmaps-index';
const LOCAL_STORAGE_PREFIX = 'mindmap-data-';

// Helper to get local index
const getLocalIndex = () => {
    const indexStr = localStorage.getItem(LOCAL_STORAGE_INDEX_KEY);
    return indexStr ? JSON.parse(indexStr) : [];
};

export const listMaps = async (useCloud = false) => {
    if (useCloud && db) {
        try {
            const querySnapshot = await getDocs(collection(db, "maps"));
            return querySnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
                // Ensure we don't send heavy data if not needed, but Firestore retrieves full doc.
                // ideally we would separate metadata, but for this simple app it's fine.
            }));
        } catch (error) {
            console.error("Error listing cloud maps:", error);
            return [];
        }
    }

    return getLocalIndex();
};

export const saveMap = async (mapId, mapName, nodes, edges, useCloud = false) => {
    const timestamp = new Date().toISOString();
    const data = {
        id: mapId,
        name: mapName,
        nodes,
        edges,
        lastModified: timestamp
    };

    // Local Storage
    const index = getLocalIndex();
    const existingEntryIndex = index.findIndex(item => item.id === mapId);
    const metadata = { id: mapId, name: mapName, lastModified: timestamp };

    if (existingEntryIndex >= 0) {
        index[existingEntryIndex] = metadata;
    } else {
        index.push(metadata);
    }

    localStorage.setItem(LOCAL_STORAGE_INDEX_KEY, JSON.stringify(index));
    localStorage.setItem(LOCAL_STORAGE_PREFIX + mapId, JSON.stringify(data));

    if (useCloud && db) {
        try {
            await setDoc(doc(db, "maps", mapId), data);
            return { success: true, method: 'cloud' };
        } catch (error) {
            console.error("Error saving to cloud:", error);
            return { success: false, error };
        }
    }

    return { success: true, method: 'local' };
};

export const loadMap = async (mapId, useCloud = false) => {
    if (useCloud && db) {
        try {
            const docRef = doc(db, "maps", mapId);
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
                return docSnap.data();
            }
        } catch (error) {
            console.error("Error loading from cloud:", error);
            return null;
        }
    }

    const localData = localStorage.getItem(LOCAL_STORAGE_PREFIX + mapId);
    if (localData) {
        return JSON.parse(localData);
    }

    return null;
};
