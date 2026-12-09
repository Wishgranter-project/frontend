import ContextualElement from './ContextualElement';

/**
 * Represents a playlist item.
 *
 * A playlist item or an album.
 *
 * @class
 */
class PlaylistItem extends ContextualElement
{
    /**
     * @inheritdoc
     */
    static elementName = 'playlist-item';

    /**
     * Constructor.
     *
     * @param {Object} item
     * The item, artist, title etc.
     * @param {Object} options
     * Options regarding how to render the element.
     */
    __construct(item = {}, options = {})
    {
        super.__construct();
        PlaylistItem.normalizeItem(item);
        this.item    = item;
        this.options = options;
    }

    /**
     * @inheritdoc
     */
    render()
    {
        super.render();
        this.classList.add('playlist-item');

        if (this.item.uuid) {
            this.setAttribute('data-uuid', this.item.uuid);
        }

        if (this.item.xxxOriginal) {
            this.setAttribute('data-original', this.item.xxxOriginal);
        }

        this.subRenderHeader();
        this.subRenderBody();
        this.subRenderFooter();        
    }

    /**
     * Renders the play button.
     *
     * @protected
     */
    subRenderHeader()
    {
        if (this.options.disablePlayButton) {
            return;
        }

        this.$refs.header = this.createAndAttach('div', {class: 'playlist-item__header'}, [
            this.$refs.playButton = this.create('button', null, this.createAndAttach('span', {class: 'fa fa-play'}))
        ]);

        this.$refs.playButton.addEventListener('click', () => 
        {
            this.fireEvent('queue:intention:play-this-now', {
                item: this.item
            });
        });
    }

    /**
     * Renders the title, artist name and links.
     *
     * @protected
     */
    subRenderBody()
    {
        var title = this.item.title || this.item.album;
        this.$refs.body = this.createAndAttach('div', {class: 'playlist-item__body'});
        this.$refs.title = this.$refs.body.createAndAttach('span', {class: 'playlist-item__title'}, [ title ]);

        for (var artist of this.item.artist) {
            this.addArtist(artist);
        }

        for (var artist of this.item.featuring) {
            this.addArtist(artist);
        }

        for (var soundtrack of this.item.soundtrack) {
            this.addSoundtrack(soundtrack);
        }
    }

    addArtist(artist)
    {
        this.$refs.body.createAndAttach('span', {class: 'playlist-item__artist playlist-item__info'}, [ 
            this.create('a', {href: `#user:${this.options.userId}/search?artist="${artist}"`, title: artist }, artist), 
            ' ',
            this.create('a', {href: `#discover:albums?artist=${artist}`, title: `${artist}`}, this.createAndAttach('span', {class: 'fa fa-search'}))
        ]);
    }

    addSoundtrack(soundtrack)
    {
        this.$refs.body.createAndAttach('span', {class: 'playlist-item__soundtrack playlist-item__info'}, [ 
            this.create('a', {href: `#user:${this.options.userId}/search?soundtrack="${soundtrack}"`, title: soundtrack }, soundtrack)
        ]);
    }

    /**
     * Renders the button to open the context menu.
     *
     * @protected
     */
    subRenderFooter()
    {
        this.$refs.footer = this.createAndAttach('div', {class: 'playlist-item__footer'});
        this.$refs.popupButton = this.$refs.footer.createAndAttach('button', null, this.create('span', { class: 'fa fa-ellipsis-v' }));

        this.$refs.popupButton.addEventListener('click', (evt) => 
        {
            evt.stopPropagation();
            this.openContextMenu(evt)
        });
    }

    /**
     * @inheritdoc
     */
    getDefaultContextActions()
    {
        var actions = {};

        actions.addToPlaylist = {
            title: 'Save to collection',
            helpText: 'Add item to a playlist',
            icon: 'fa-plus',
            onClick: () => 
            {
                this.fireEvent('item:intention:add-to-collection', {
                    items: [ this.item ]
                });
            }
        };

        actions.playNext = {
            title: 'Play next',
            helpText: 'Play once the current song is finished',
            icon: 'fa-minus',
            onClick: () =>
            {
                this.fireEvent('queue:intention:play-it-next', {item: this.item});
            }
        };

        if (!this.item.uuid) {
            return actions;
        }

        actions.editItem = {
            title: 'Edit it',
            helpText: 'Edit item in your collection',
            icon: 'fa-pencil',
            onClick: () => 
            {
                this.fireEvent('item:intention:edit', {uuid: this.item.uuid})
            }
        };

        actions.findLyrics = {
            title: 'Lyrics',
            helpText: 'Find lyrics',
            icon: 'fa-pencil',
            onClick: () => 
            {
                var query = this.item.title + ' ';
                if (this.item.artist) {
                    query += Array.isArray(this.item.artist)
                        ? this.item.artist.join(' ')
                        : this.item.artist;
                }

                window.open('https://genius.com/search?q=' + query, '_blank');
            }
        };

        actions.removeItem = {
            title: 'Delete item',
            helpText: 'Delete item from your collection',
            icon: 'fa-times',
            onClick: () => 
            {
                this.fireEvent('item:intention:delete', {uuid: this.item.uuid});
            }
        };

        return actions;
    }

    /**
     * Normalizes an item.
     *
     * @param {Object} item
     * Playlist item.
     */
    static normalizeItem(item) {
        if (!item.artist) {
            item.artist = [];
        } else {
            item.artist = Array.isArray(item.artist)
                ? item.artist
                : [item.artist];
        }

        if (!item.featuring) {
            item.featuring = [];
        } else {
            item.featuring = Array.isArray(item.featuring)
                ? item.featuring
                : [item.featuring];
        }

        if (!item.soundtrack) {
            item.soundtrack = [];
        } else {
            item.soundtrack = Array.isArray(item.soundtrack)
                ? item.soundtrack
                : [item.soundtrack];
        }
    }
}

PlaylistItem.register();

export default PlaylistItem;
