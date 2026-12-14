import CustomElement        from './CustomElement';
import AppNavigation        from './Component/Navigation/AppNavigation';
import ReproductionControls from './Component/ReproductionControls';
//=============================================================================
import QueueDisplay         from './QueueDisplay';
import Stage                from './Stage';
//=============================================================================
import ModalAddToPlaylist   from './Component/Modal/ModalAddToPlaylist';
import ModalItemAdd         from './Component/Modal/ModalItemAdd';
import ModalItemEdit        from './Component/Modal/ModalItemEdit';
import ModalPlaylistAdd     from './Component/Modal/ModalPlaylistAdd';
import ModalPlaylistEdit    from './Component/Modal/ModalPlaylistEdit';
//=============================================================================
import Queue                from '../../Line/Queue';
import History              from '../../Line/History';
import ContextFactory       from '../../Line/ContextFactory';
import ContextPlaylist      from '../../Line/ContextPlaylist';
import ContextSearch        from '../../Line/ContextSearch';
import Lineup               from '../../Line/Lineup';
import State                from '../../State/State';
//=============================================================================
import PlaylistItem         from './Component/PlaylistItem';
import ViewPlaylist         from './View/ViewPlaylist';

class App extends CustomElement
{
    /**
     * @inheritdoc
     */
    static elementName = 'the-app';

    /**
     * Constructor.
     *
     * @param {Api} api
     * To communicate with the backend.
     */
    __construct(api)
    {
        super.__construct();
        this.api            = api;
        this.state          = {
            queue:      new State('state.queue'),
            history:    new State('state.history'),
        }
        this.contextFactory = new ContextFactory(this.api);
        this.contextFactory
            .register(ContextPlaylist)
            .register(ContextSearch);

        //--------------------------------------------------

        this.setHistory(this.loadHistory());

        const lineup = this.loadLineup();
        if (this.isShuffleOn && !lineup.isShuffled()) {
            lineup.shuffle();
        } else if (!this.isShuffleOn && lineup.isShuffled()) {
            lineup.unshuffle();
        }

        this.setLineup(lineup);
        this.updateReproductionTray();
    }

    /**
     * @inheritdoc
     */
    render()
    {
        this.classList.add('app');

        this.$refs.stage = new Stage();
        this.$refs.stage.instantiateRouteCollection(this.api);

        this.$refs.middle = this.createAndAttach('div', {class: 'app__middle'}, [
            this.$refs.navMenu = AppNavigation.instantiate(this.api),
            this.$refs.stage,
            this.$refs.queueDisplay = QueueDisplay.instantiate(this.api.defaultUserId)
        ]);

        this.$refs.footer = this.createAndAttach('div', {class: 'app__footer'}, [
            this.$refs.controls = ReproductionControls.instantiate(this.api, null, null, null, this.isShuffleOn)
        ]);      

        if (!this.$refs.stage.restoreTabs()) {
            this.$refs.stage.openHomePage();
        }

        //------------------------------

        this.addEventListeners({
            'playable:ended':                    this.onTrackHasFinished.bind(this),
            'player:intention:toggle-shuffle':   this.onRequestToToggleShuffle.bind(this),

            'queue:intention:play-this-now':     this.onRequestToPlayNewItem.bind(this),
            'queue:intention:forward':           this.onRequestToForwardQueue.bind(this),
            'queue:intention:rewind':            this.onRequestToRewindQueue.bind(this),
            'queue:intention:play-it-next':      this.onRequestToPlayItemNext.bind(this),

            'collection:intention:download':     this.onRequestToDownloadCollection.bind(this),

            'item:newly-created':                this.onNewItemCreated.bind(this),
            'item:updated':                      this.onItemUpdated.bind(this),
            'item:intention:compose-new':        this.onRequestToComposeNewItem.bind(this),
            'item:intention:edit':               this.onRequestToEditItem.bind(this),
            'item:intention:delete':             this.onRequestToDeleteItem.bind(this),
            'item:intention:add-to-collection':  this.onRequestToAddItemToCollection.bind(this),

            'playlist:newly-created':            this.onNewPlaylistCreated.bind(this),
            'playlist:updated':                  this.onPlaylistUpdated.bind(this),
            'playlist:intention:compose-new':    this.onRequestToComposeNewPlaylist.bind(this),
            'playlist:intention:edit':           this.onRequestToEditPlaylist.bind(this),
            'playlist:intention:delete':         this.onRequestToDeletePlaylist.bind(this),
            'playlist:intention:download':       this.onRequestToDownloadPlaylist.bind(this),
            'gui:summon-queue':                  this.onGuiSummonQueue.bind(this)
        });

        window.document.addEventListener('history:updated', this.onHistoryUpdated.bind(this));
        window.document.addEventListener('queue:updated', this.onQueueUpdated.bind(this));

        if (this.lineup.queue.length) {
            this.setupItem(this.lineup.queue[0], false);
        }

        this.updateReproductionTray();
    }

    get isShuffleOn()
    {
        return this.state.queue.get('shuffle') == 1;
    }

    turnShuffleOff()
    {
        this.state.queue.set('shuffle', 0);
        this.$refs.controls.turnShuffleOff();

        if (!this.lineup) {
            return;
        }

        this.lineup.unshuffle();
        this.saveLineup(this.lineup);
    }

    turnShuffleOn()
    {
        this.state.queue.set('shuffle', 1);
        this.$refs.controls.turnShuffleOn();

        if (!this.lineup) {
            return;
        }

        this.lineup.shuffle();
        this.saveLineup(this.lineup);
    }

    /**
     * Commits the reproduction history to memory.
     *
     * @protected
     *
     * @param {History} history
     * History object.
     */
    saveHistory(history)
    {
        this.state.history.set('items', history);
    }

    /**
     * Loads the reproduction history from memory.
     *
     * @protected
     *
     * @returns {History}
     * History object.
     */
    loadHistory()
    {
        const history = new History();
        const items = this.state.history.get('items');

        if (items && items.length) {
            history.add(items);
        }

        return history;
    }

    /**
     * Set the active reproduction history.
     *
     * @protected
     *
     * @param {History} history
     * History object.
     */
    setHistory(history)
    {
        this.history = history;
        this.updateReproductionTray();
    }

    /**
     * Loads the reproduction lineup from memory.
     *
     * @protected
     *
     * @returns {Lineup}
     * The lineup object.
     */
    loadLineup()
    {
        const serialized = this.state.queue.get('context');
        const items = this.state.queue.get('items');

        const context = !serialized
            ? null
            : this.contextFactory.instantiate(serialized);

        const queue = !items
            ? Queue.instantiate([])
            : Queue.instantiate(items);
        
        return new Lineup(queue, context);
    }

    /**
     * Commits the reproduction lineup to memory.
     *
     * @protected
     *
     * @param {Lineup} lineup
     * Lineup object.
     */
    saveLineup(lineup)
    {
        if (lineup.context) {
            this.state.queue.set('context', lineup.context.serialize());
        }

        this.state.queue.set('items', lineup.queue);
    }

    setLineup(lineup)
    {
        this.lineup = lineup;

        if (this.lineup.queue.length <= 1) {
            this.lineup.fetchMore();
        }

        this.updateReproductionTray();
    }

    updateReproductionTray()
    {
        if (!this.$refs.queueDisplay) {
            return;
        }

        this.$refs.queueDisplay.refresh(this.lineup.queue, this.history);
    }

    async advanceTheQueue()
    {
        return this.lineup.getNextInLine().then( (next) => 
        {
            var current = this.lineup.queue.dequeue();
            this.history.add(current);

            if (!next) {
                console.log('Showrunner: Nothing else to play');
                return;
            }
            
            return this.playItem(next);
        });
    }
 
    async playItem(item)
    {
        const isAlbum = item.hasOwnProperty('album') && !item.hasOwnProperty('title');

        if (!isAlbum) {
            return this.setupItem(item, true);
        }

        var artist = Array.isArray(item.artist)
            ? item.artist[0]
            : item.artist;

        var response = await this.api.discover.getAlbum(item.album, artist).fetch();

        // Remove the album from the queue ...
        this.lineup.queue.dequeue();

        // ... and drop in its tracks.
        var tracks = [];
        for (var t of response.data.tracks) {
            tracks.push({
                title: t,
                artist,
                album: item.album
            })
        }

        this.lineup.queue.cutToTheFrontOfTheLine(tracks);
        return this.setupItem(this.lineup.queue.front, true);
    }

    /**
     * Set up a music to be reproduced.
     *
     * @protected
     *
     * @param {Object} item
     * Description of a music.
     * @param {bool} autoPlay
     * If it should begin playing once ready.
     *
     * @returns {Promise}
     * To be resolved when the server responds.
     */
    async setupItem(item, autoPlay = true)
    {
        return this.findResourcesForMusicalItem(item).then( (response) =>
        {
            if (!response.data.length) {
                alert('Show runner: Nothing found to play');
                return;
            }

            this.$refs.controls.remove();
            this.$refs.controls = ReproductionControls.instantiate(this.api, item, response.data, autoPlay, this.isShuffleOn);
            this.$refs.footer.append(this.$refs.controls);

            return response;
        });
    }

    /**
     * Finds resources for item to be played
     *
     * @param {object} item
     * The item describing the song.
     *
     * @returns {Promise}
     * To be resolved when the server responds.
     */
    async findResourcesForMusicalItem(item)
    {
        console.log('Show runner: searching for source to play');

        var params = {}
        for (var prp of Object.keys(item)) {
            if (['uuid', 'xxxOriginal'].includes(prp)) {
                continue;
            }

            params[prp] = item[prp];
        }

        return this.api.wish.forMusic(params);
    }

    updateItem(uuid, original, item)
    {
        var query = uuid
            ? `${PlaylistItem.elementName}[data-uuid='${uuid}']`
            : `${PlaylistItem.elementName}[data-original='${original}']`

        PlaylistItem.normalizeItem(item);

        document.querySelectorAll(query).forEach((el) => {
            for (var prp in item) {
                if (['uuid', 'xxxOriginal'].includes(prp)) {
                    continue;
                }

                el.item[prp] = item[prp];
                el.refresh();
            }
        });
    }

    /**
     * Event listener.
     *
     * @protected
     * 
     * @listens history:updated
     *
     * @param {Event} evt
     * Event
     */
    onHistoryUpdated(evt)
    {
        const history = evt.detail;
        const resume = history.slice(0, 30);
        this.saveHistory(resume);
        this.updateReproductionTray();
    }

    /**
     * Event listener.
     *
     * @protected
     * 
     * @listens queue:updated
     *
     * @param {Event} evt
     * Event
     */
    onQueueUpdated(evt)
    {
        this.saveLineup(evt.detail);
        this.updateReproductionTray();
    }

    /**
     * Event listener.
     *
     * @protected
     *
     * @listens playable:ended
     *
     * @param {Event} evt
     * Event to react to.
     */
    onTrackHasFinished(evt)
    {
        console.log('-------------------------------');
        console.log('Show runner: song ended, next.');
        this.advanceTheQueue();
    }

    /**
     * Event listener.
     *
     * @protected
     *
     * @listens player:intention:toggle-shuffle
     *
     * @param {Event} evt
     * Event to react to.
     */
    onRequestToToggleShuffle(evt)
    {
        this.isShuffleOn
            ? this.turnShuffleOff()
            : this.turnShuffleOn();
    }

    /**
     * Event listener.
     *
     * @protected
     *
     * @listens queue:intention:play-this-now
     *
     * @param {Event} evt
     * Event to react to.
     */
    onRequestToPlayNewItem(evt)
    {
        var { item, lineup } = evt.detail;

        console.log('-------------------------------');
        console.log('Show runner: New item selected');

        // Has a queue attached to it ?
        if (lineup && lineup.queue.length) {
            
            var oldLineup = this.lineup;

            if (oldLineup.queue.front) {
                this.history.add(oldLineup.queue.front);
            }

            if (this.isShuffleOn) {
                lineup.shuffle(true);
            }

            this.setLineup(lineup);
            this.saveLineup(lineup);
            this.playItem(lineup.queue.front);

            return;
        }

        var current = this.lineup.queue.dequeue();
        if (current) {
            // Add the one in front to the history.
            this.history.add(current);
        }

        // Add item to the beginning of the queue.
        this.lineup.queue.cutToTheFrontOfTheLine(item);
        // add previous to history etc
        Array.isArray(item)
            ? this.playItem(item[0])
            : this.playItem(item);
    }

    /**
     * Event listener.
     *
     * @protected
     *
     * @listens queue:intention:forward
     *
     * @param {Event} evt
     * Event to react to.
     */
    onRequestToForwardQueue(evt)
    {
        console.log('-------------------------------');
        console.log('Show runner: song skipped, next.');
        this.advanceTheQueue();
    }

    /**
     * Event listener.
     *
     * @protected
     *
     * @listens queue:intention:rewind
     *
     * @param {Event} evt
     * Event to react to.
     */
    onRequestToRewindQueue(evt)
    {
        if (! this.history.length) {
            return;
        }

        console.log('-------------------------------');
        console.log('Show runner: rewinding queue.');

        var previous = this.history.rewind(1)[0];
        this.lineup.queue.cutToTheFrontOfTheLine(previous);

        this.playItem(previous);
    }

    /**
     * Event listener.
     *
     * @protected
     *
     * @listens queue:intention:play-it-next
     *
     * @param {Event} evt
     * Event to react to.
     */
    onRequestToPlayItemNext(evt)
    {
        var { item } = evt.detail;

        this.lineup.queue.length == 0
            ? this.playItem(item)
            : this.lineup.queue.cutTheLine(item, 1);
    }

    /**
     * Event listener.
     *
     * @protected
     *
     * @listens collection:intention:download
     *
     * @param {Event} evt
     * Event to react to.
     */
    onRequestToDownloadCollection(evt)
    {
        this.api.manageUser().collection.downloadAll();
    }

    /**
     * Event listener.
     *
     * @protected
     *
     * @listens item:newly-created
     *
     * @param {Event} evt
     * Event to react to.
     */
    onNewItemCreated(evt)
    {
        var playlistView = document.querySelector(`${ViewPlaylist.elementName}[data-playlist="${evt.detail.playlist}"]`);
        if (!playlistView) {
            return;
        }

        playlistView.itemsAdded(evt.detail.items);
    }

    /**
     * Event listener.
     *
     * @protected
     *
     * @listens item:updated
     *
     * @param {Event} evt
     * Event to react to.
     */
    onItemUpdated(evt)
    {
        for (var item of evt.detail.items) {
            this.updateItem(item.uuid, null, item);

            if (item.xxxOriginal) {
                this.updateItem(null, item.xxxOriginal, item);
            }
        }
    }

    /**
     * Event listener.
     *
     * @protected
     *
     * @listens item:intention:compose-new
     *
     * @param {Event} evt
     * Event to react to.
     */
    onRequestToComposeNewItem(evt)
    {
        var modal = ModalItemAdd.instantiate(this.api, evt.detail.playlistId);
        this.append(modal);
    }

    /**
     * Event listener.
     *
     * @protected
     *
     * @listens item:intention:edit
     *
     * @param {Event} evt
     * Event to react to.
     */
    onRequestToEditItem(evt)
    {
        var modal = ModalItemEdit.instantiate(this.api, evt.detail.uuid);
        this.append(modal);
    }

    /**
     * Event listener.
     *
     * @protected
     *
     * @listens item:intention:delete
     *
     * @param {Event} evt
     * Event to react to.
     */
    onRequestToDeleteItem(evt)
    {
        if (!confirm('Are you sure you want to remove it from your collection ?')) {
            return;
        }

        this.api.manageUser().collection.manageItem(evt.detail.uuid).delete();
        evt.target.remove();
    }

    /**
     * Event listener.
     *
     * @protected
     *
     * @listens item:intention:add-to-collection
     *
     * @param {Event} evt
     * Event to react to.
     */
    onRequestToAddItemToCollection(evt)
    {
        var modal = ModalAddToPlaylist.instantiate(this.api, evt.detail.items);
        this.append(modal);
    }

    /**
     * Event listener.
     *
     * @protected
     *
     * @listens playlist:newly-created
     *
     * @param {Event} evt
     * Event to react to.
     */
    onNewPlaylistCreated(evt)
    {
        this.$refs.navMenu.refresh();
    }

    /**
     * Event listener.
     *
     * @protected
     *
     * @listens playlist:updated
     *
     * @param {Event} evt
     * Event to react to.
     */
    onPlaylistUpdated()
    {
        this.$refs.navMenu.refresh();
    }

    /**
     * Event listener.
     *
     * @protected
     *
     * @listens playlist:intention:compose-new
     *
     * @param {Event} evt
     * Event to react to.
     */
    onRequestToComposeNewPlaylist(evt)
    {
        var modal = ModalPlaylistAdd.instantiate(this.api);
        this.append(modal);
    }

    /**
     * Event listener.
     *
     * @protected
     *
     * @listens playlist:intention:edit
     *
     * @param {Event} evt
     * Event to react to.
     */
    onRequestToEditPlaylist(evt)
    {
        var modal = ModalPlaylistEdit.instantiate(this.api, evt.detail.playlistId);
        this.append(modal);
    }

    /**
     * Event listener.
     *
     * @protected
     *
     * @listens playlist:intention:delete
     *
     * @param {Event} evt
     * Event to react to.
     */
    onRequestToDeletePlaylist(evt)
    {
        if (!confirm('Are you sure you want to delete the playlist ?')) {
            return;
        }

        this.api.manageUser().collection.managePlaylist(evt.detail.playlistId).delete().then(() =>
        {
            this.$refs.navMenu.refresh();
        });

        window.location.hash = '#home';
    }

    /**
     * Event listener.
     *
     * @protected
     *
     * @listens playlist:intention:download
     *
     * @param {Event} evt
     * Event to react to.
     */
    onRequestToDownloadPlaylist(evt)
    {
        this.api.manageUser()
            .collection.managePlaylist(evt.detail.playlistId)
            .download();
    }

    /**
     * Event listener.
     *
     * @protected
     *
     * @listens gui:summon-queue
     *
     * @param {Event} evt
     * Event to react to.
     */
    onGuiSummonQueue()
    {
        this.$refs.queueDisplay.toggle();
    }
}

App.register();

export default App;