document.addEventListener('DOMContentLoaded', () => {
    // --- DOM要素の参照を取得 ---
    const searchForm = document.getElementById('search-form');
    const searchInput = document.getElementById('search-input');
    const searchResultsContainer = document.getElementById('search-results');
    const debugButton = document.getElementById('debug-button');
    const apiKeyInput = document.getElementById('api-key-input');
    const saveApiKeyButton = document.getElementById('save-api-key-button');

    const API_BASE_URL = 'https://www.bungie.net/Platform';
    const API_KEY_STORAGE_KEY = 'bungie_api_key';

    /**
     * localStorageからAPIキーを取得します。
     * @returns {string|null} 保存されているAPIキー、またはnull
     */
    const getApiKey = () => localStorage.getItem(API_KEY_STORAGE_KEY);

    /**
     * APIキーをlocalStorageに保存します。
     */
    const saveApiKey = () => {
        const newApiKey = apiKeyInput.value.trim();
        if (newApiKey) {
            localStorage.setItem(API_KEY_STORAGE_KEY, newApiKey);
            alert('APIキーを保存しました。');
        } else {
            alert('APIキーを入力してください。');
        }
    };

    /**
     * APIの結果オブジェクトから単一のテーブル行HTMLを生成します。
     * @param {object} result - APIから返された単一のアイテム結果オブジェクト
     * @returns {string} テーブル行のHTML文字列
     */
    const createResultRowHtml = (result) => {
        const item = result.displayProperties;
        const tierTypeName = result.inventory?.tierTypeName || 'Common';
        // レアリティ名からCSSクラスを生成 (例: "Exotic" -> "rarity-exotic")
        const rarityClass = `rarity-${tierTypeName.toLowerCase().replace(/\s/g, '-')}`;

        // アイコンが存在しない場合があるため、フォールバックを設定
        const iconSrc = item.hasIcon ? `https://www.bungie.net${item.icon}` : '';
        return `
            <tr class="${rarityClass}">
                <td><img src="${iconSrc}" alt="${item.name}" class="item-icon"></td>
                <td>${item.name}</td>
                <td>${result.itemTypeAndTierDisplayName || 'アイテム'}</td>
            </tr>
        `;
    };
    /**
     * APIから取得した検索結果をHTMLに描画します。
     * @param {Array} results - Bungie.net APIから返されたアイテムの配列
     */
    const displayResults = (results) => {
        // 結果が0件の場合のメッセージ
        if (!results || results.length === 0) {
            searchResultsContainer.innerHTML = '<p>検索結果が見つかりませんでした。</p>';
            return;
        }

        // 検索結果をリストとして表示するHTMLを生成
        const resultsHtml = `
            <table class="results-table">
                <thead>
                    <tr>
                        <th>アイコン</th>
                        <th>名前</th>
                        <th>種類</th>
                    </tr>
                </thead>
                <tbody>
                    ${results.map(createResultRowHtml).join('')}
                </tbody>
            </table>
        `;
        searchResultsContainer.innerHTML = resultsHtml;
    };
    /**
     * フォームの送信イベントを処理し、Bungie.net APIを呼び出します。
     * @param {Event} event - フォームの送信イベント
     */
    const handleSearch = (event) => {
        event.preventDefault(); // フォームのデフォルトの送信動作（ページ再読み込み）をキャンセル

        const searchTerm = searchInput.value.trim();
        if (!searchTerm) {
            searchResultsContainer.innerHTML = '<p>検索キーワードを入力してください。</p>';
            return;
        }

        const apiKey = getApiKey();
        if (!apiKey) {
            alert('APIキーが設定されていません。左のフォームからAPIキーを入力して保存してください。');
            searchResultsContainer.innerHTML = '<p style="color: red;">APIキーが設定されていません。</p>';
            return;
        }

        // 検索中に「検索中...」というメッセージを表示
        searchResultsContainer.innerHTML = '<p>検索中...</p>';

        const xhr = new XMLHttpRequest();
        const endpoint = `${API_BASE_URL}/Destiny2/Armory/Search/DestinyInventoryItemDefinition/${encodeURIComponent(searchTerm)}/0`;

        xhr.open('GET', endpoint, true);
        xhr.setRequestHeader('X-API-Key', apiKey);

        xhr.onreadystatechange = function() {
            if (this.readyState === 4) { // リクエスト完了
                if (this.status === 200) { // 通信成功
                    try {
                        const data = JSON.parse(this.responseText);
                        // Bungie.net APIが返す内部的なエラーコードをチェック (1は成功)
                        if (data.ErrorCode !== 1) {
                            throw new Error(`Bungie.net APIエラー: ${data.Message}`);
                        }
                        console.log('APIからのレスポンス:', data);
                        displayResults(data.Response?.results?.results);
                    } catch (error) {
                        console.error('検索処理中にエラーが発生しました:', error);
                        searchResultsContainer.innerHTML = `<p style="color: red;">エラーが発生しました: ${error.message}</p>`;
                    }
                } else {
                    // HTTPエラー
                    const errorMessage = `APIリクエストに失敗しました。ステータス: ${this.status}`;
                    console.error('検索処理中にエラーが発生しました:', new Error(errorMessage));
                    searchResultsContainer.innerHTML = `<p style="color: red;">エラーが発生しました: ${errorMessage}</p>`;
                }
            }
        };

        xhr.onerror = function() {
            const errorMessage = 'ネットワークエラーが発生しました。接続を確認してください。';
            console.error('検索処理中にエラーが発生しました:', new Error(errorMessage));
            searchResultsContainer.innerHTML = `<p style="color: red;">エラーが発生しました: ${errorMessage}</p>`;
        };

        xhr.send();
    };

    /**
     * デバッグボタンのクリックイベントを処理します。
     * 特定のアイテム（ギャラルホルン）を取得してAPI接続をテストします。
     */
    const handleDebug = async () => {
        // --- デバッグ用のサンプル武器ハッシュリスト ---
        const sampleWeaponHashes = [
            '1363886209', // ギャラルホルン (Exotic)
            '347366834',  // 切り札 (Exotic)
            '4221919371', // フェイトブリンガー (Legendary)
            '2923282663', // IKELOS_SMG_v1.0.3 (Legendary)
            '4224822420', // 悲嘆 (Exotic Sword)
            '853939957',  // リザレクション・レメディ (Rare)
        ];

        const apiKey = getApiKey();
        if (!apiKey) {
            alert('APIキーが設定されていません。左のフォームからAPIキーを入力して保存してください。');
            searchResultsContainer.innerHTML = '<p style="color: red;">APIキーが設定されていません。</p>';
            return;
        }

        // 先にテーブルの骨格とステータス表示用の要素を準備
        searchResultsContainer.innerHTML = `
            <table class="results-table">
                <thead>
                    <tr>
                        <th>アイコン</th>
                        <th>名前</th>
                        <th>種類</th>
                    </tr>
                </thead>
                <tbody id="results-tbody"></tbody>
            </table>
            <p id="debug-status" style="margin-top: 1rem; color: #606770;"></p>
        `;
        const resultsTbody = document.getElementById('results-tbody');
        const debugStatus = document.getElementById('debug-status');
        
        const apiBaseUrl = API_BASE_URL;
        let loadedCount = 0;

        // for...of ループを使い、各武器を順番に処理する
        for (const hash of sampleWeaponHashes) {
            try {
                const endpoint = `${apiBaseUrl}/Destiny2/Manifest/DestinyInventoryItemDefinition/${hash}/`;
                const response = await fetch(endpoint, {
                    method: 'GET',
                    headers: { 'X-API-Key': apiKey },
                });

                if (!response.ok) {
                    const errorMessage = `取得失敗 (Status: ${response.status})`;
                    console.warn(`ハッシュ ${hash} の取得に失敗: ${errorMessage}`);
                    // エラー情報をテーブルに表示
                    const errorRowHtml = `
                        <tr class="rarity-common">
                            <td>-</td>
                            <td>ハッシュ: ${hash}</td>
                            <td>${errorMessage}</td>
                        </tr>`;
                    resultsTbody.insertAdjacentHTML('beforeend', errorRowHtml);
                    continue; // 次の武器へ
                }

                const data = await response.json();
                if (data.ErrorCode === 1) {
                    // 成功した場合、テーブルに行を追加
                    const rowHtml = createResultRowHtml(data.Response);
                    resultsTbody.insertAdjacentHTML('beforeend', rowHtml);
                    loadedCount++;
                } else {
                    console.warn(`ハッシュ ${hash} の取得でAPIエラー: ${data.Message}`);
                }
            } catch (error) {
                console.error(`ハッシュ ${hash} の処理中にエラーが発生しました:`, error);
            }
            // 1件処理するごとにステータスを更新
            debugStatus.textContent = `読み込み中: ${loadedCount} / ${sampleWeaponHashes.length} 件`;
        }
        debugStatus.textContent = `読み込み完了: ${loadedCount} 件の武器情報を表示しました。`;
    };

    // --- 初期化処理 ---
    // ページ読み込み時に保存されているAPIキーを入力欄に設定
    apiKeyInput.value = getApiKey() || '';

    // --- イベントリスナーの設定 ---
    // フォームが送信されたときに handleSearch 関数を実行する
    searchForm.addEventListener('submit', handleSearch);
    debugButton.addEventListener('click', handleDebug);
    saveApiKeyButton.addEventListener('click', saveApiKey);
});