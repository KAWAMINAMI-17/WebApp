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
                    ${results.map(result => {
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
                }).join('')}
                </tbody>
            </table>
        `;
        searchResultsContainer.innerHTML = resultsHtml;
    };
    /**
     * フォームの送信イベントを処理し、Bungie.net APIを呼び出します。
     * @param {Event} event - フォームの送信イベント
     */
    const handleSearch = async (event) => {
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

        try {
            const endpoint = `${API_BASE_URL}/Destiny2/Armory/Search/DestinyInventoryItemDefinition/${encodeURIComponent(searchTerm)}/0`;

            // fetch APIを使ってリクエストを送信
            const response = await fetch(endpoint, {
                method: 'GET',
                headers: {
                    'X-API-Key': apiKey
                }
            });

            // HTTPステータスコードが200番台でない場合はエラーを投げる
            if (!response.ok) {
                throw new Error(`APIリクエストに失敗しました。ステータス: ${response.status}`);
            }

            const data = await response.json();

            // Bungie.net APIが返す内部的なエラーコードをチェック (1は成功)
            if (data.ErrorCode !== 1) {
                throw new Error(`Bungie.net APIエラー: ${data.Message}`);
            }

            // 取得したデータをコンソールに出力します
            console.log('APIからのレスポンス:', data);

            // 取得した結果を描画関数に渡す
            displayResults(data.Response?.results?.results);
        } catch (error) {
            console.error('検索処理中にエラーが発生しました:', error);
            searchResultsContainer.innerHTML = `<p style="color: red;">エラーが発生しました: ${error.message}</p>`;
        }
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

        searchResultsContainer.innerHTML = '<p>サンプル武器リストを読み込み中...</p>';

        try {
            const apiBaseUrl = API_BASE_URL;

            // 各武器の情報を取得するAPIリクエストのPromise配列を作成
            const weaponPromises = sampleWeaponHashes.map(hash => {
                const endpoint = `${apiBaseUrl}/Destiny2/Manifest/DestinyInventoryItemDefinition/${hash}/`;
                return fetch(endpoint, {
                    headers: { 'X-API-Key': apiKey }
                }).then(response => {
                    if (!response.ok) throw new Error(`ハッシュ ${hash} の取得に失敗`);
                    return response.json();
                });
            });

            // すべてのAPIリクエストが完了するのを待つ
            const responses = await Promise.all(weaponPromises);

            // レスポンスから必要なデータを抽出し、displayResultsが期待する形式に変換
            const weaponData = responses
                .filter(res => res.ErrorCode === 1) // 成功したレスポンスのみフィルタリング
                .map(res => ({
                    displayProperties: res.Response.displayProperties,
                    inventory: res.Response.inventory,
                    itemTypeAndTierDisplayName: res.Response.itemTypeAndTierDisplayName,
                    hash: res.Response.hash
                }));

            if (weaponData.length === 0) {
                throw new Error('武器情報の取得に失敗しました。');
            }
            
            // 取得した武器リストを描画関数に渡す
            displayResults(weaponData);
        } catch (error) {
            console.error('デバッグ処理中にエラーが発生しました:', error);
            searchResultsContainer.innerHTML = `<p style="color: red;">デバッグ中にエラーが発生しました: ${error.message}</p>`;
        }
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