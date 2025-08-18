document.addEventListener('DOMContentLoaded', () => {
    // --- DOM要素の参照を取得 ---
    const searchForm = document.getElementById('search-form');
    const searchInput = document.getElementById('search-input');
    const searchResultsContainer = document.getElementById('search-results');
    const debugButton = document.getElementById('debug-button');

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

        // 設定ファイルが読み込まれているか、APIキーが設定されているかチェック
        if (typeof window.BUNGIE_API_CONFIG === 'undefined' || !window.BUNGIE_API_CONFIG.API_KEY) {
            alert('警告: API設定ファイル(js/config.js)が読み込まれていないか、APIキーが設定されていません。');
            searchResultsContainer.innerHTML = '<p style="color: red;">API設定が不完全です。`js/config.js`を確認してください。</p>';
            return;
        }

        // APIキーがデフォルト値のままかチェック
        if (window.BUNGIE_API_CONFIG.API_KEY === 'YOUR_API_KEY_HERE') {
            alert('警告: Bungie.net APIキーが設定されていません。js/config.js ファイルを編集してください。');
            searchResultsContainer.innerHTML = '<p style="color: red;">APIキーが設定されていません。アプリケーションを正しく動作させるには、Bungie.netでAPIキーを取得し、`js/config.js`ファイルに設定する必要があります。</p>';
            return;
        }

        // 検索中に「検索中...」というメッセージを表示
        searchResultsContainer.innerHTML = '<p>検索中...</p>';

        try {
            // Bungie.net APIのエンドポイントを構築 (設定ファイルの値を使用)
            // DestinyInventoryItemDefinition は武器、防具、パークなど様々なアイテムを含みます
            const endpoint = `${window.BUNGIE_API_CONFIG.API_BASE_URL}/Destiny2/Armory/Search/DestinyInventoryItemDefinition/${encodeURIComponent(searchTerm)}/0`;

            // fetch APIを使ってリクエストを送信
            const response = await fetch(endpoint, {
                method: 'GET',
                headers: {
                    'X-API-Key': window.BUNGIE_API_CONFIG.API_KEY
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
        // --- ここにテスト用のAPIキーを直接入力してください ---
        const localDebugApiKey = 'b87abc51664d4ee78aa3016265082b11';

        // APIキーが入力されているかチェック
        if (!localDebugApiKey || localDebugApiKey === 'YOUR_DEBUG_API_KEY_HERE') {
            alert('警告: デバッグ用のAPIキーが設定されていません。js/main.js の handleDebug 関数を編集してください。');
            searchResultsContainer.innerHTML = '<p style="color: red;">デバッグ用のAPIキーが設定されていません。<br>`js/main.js`の`handleDebug`関数を編集してください。</p>';
            return;
        }

        searchResultsContainer.innerHTML = '<p>デバッグAPIを呼び出し中...</p>';

        try {
            // APIベースURLはconfig.jsから取得を試み、なければデフォルト値を使用
            const apiBaseUrl = window.BUNGIE_API_CONFIG?.API_BASE_URL || 'https://www.bungie.net/Platform';
            // Destiny 2のギャラルホルンのハッシュ値は 1363886209
            const itemHash = '1363886209';
            const endpoint = `${apiBaseUrl}/Destiny2/Manifest/DestinyInventoryItemDefinition/${itemHash}/`;

            const response = await fetch(endpoint, {
                method: 'GET',
                headers: {
                    'X-API-Key': localDebugApiKey
                }
            });

            if (!response.ok) {
                throw new Error(`APIリクエストに失敗しました。ステータス: ${response.status}`);
            }

            const data = await response.json();

            if (data.ErrorCode !== 1) {
                throw new Error(`Bungie.net APIエラー: ${data.Message}`);
            }

            const itemName = data.Response.displayProperties.name;
            console.log('デバッグ成功:', itemName); // "ギャラルホルン"
            
            // 画面に成功メッセージを表示
            searchResultsContainer.innerHTML = `<p style="color: green; font-weight: bold;">デバッグ成功！ APIから「${itemName}」の情報を取得できました。詳細はデベロッパーコンソールを確認してください。</p>`;
        } catch (error) {
            console.error('デバッグ処理中にエラーが発生しました:', error);
            searchResultsContainer.innerHTML = `<p style="color: red;">デバッグ中にエラーが発生しました: ${error.message}</p>`;
        }
    };

    // --- イベントリスナーの設定 ---
    // フォームが送信されたときに handleSearch 関数を実行する
    searchForm.addEventListener('submit', handleSearch);
    debugButton.addEventListener('click', handleDebug);
});