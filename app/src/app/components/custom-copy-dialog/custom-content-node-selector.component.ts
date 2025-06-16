import { Component, DestroyRef, EventEmitter, inject, Inject, OnInit, ViewEncapsulation } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import {
    NotificationService,
    TranslationService,
    BaseEvent
} from '@alfresco/adf-core';
import { 
    ContentNodeSelectorComponentData,
    NodeEntryEvent,
    NodeAction,
    AlfrescoApiService
} from '@alfresco/adf-content-services';
import { Node } from '@alfresco/js-api';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { OverlayContainer } from '@angular/cdk/overlay';

@Component({
    selector: 'app-custom-content-node-selector',
    templateUrl: './custom-content-node-selector.component.html',
    encapsulation: ViewEncapsulation.None,
    outputs: ['select']
})
export class CustomContentNodeSelectorComponent implements OnInit {
    NodeAction = NodeAction;

    title: string;
    action: NodeAction;
    buttonActionName: string;
    chosenNode: Node[];
    // Nœud source initial (fichier/dossier sur lequel on a fait clic droit)
    sourceNode: Node;
    currentDirectoryId: string;
    showingSearch = false;
    hasAllowableOperations = false;
    isLoading = true;
    selectedTabIndex: number = 0;
    uploadStarted: boolean = false;

    emptyFolderImageUrl: string = './assets/images/empty_doc_lib.svg';
    breadcrumbFolderNode: Node;
    
    // Event pour notifier le parent des raccourcis créés
    select = new EventEmitter();

    private readonly destroyRef = inject(DestroyRef);
    
    isShortcutDisabled = false;

    constructor(
        private translation: TranslationService,
        private notificationService: NotificationService,
        private dialog: MatDialogRef<CustomContentNodeSelectorComponent>,
        private overlayContainer: OverlayContainer,
        private apiService: AlfrescoApiService,
        @Inject(MAT_DIALOG_DATA) public data: ContentNodeSelectorComponentData
    ) {
        console.log('=== CustomContentNodeSelectorComponent constructeur appelé ===');
        console.log('Dialog:', this.dialog);
        console.log('Data:', this.data);
        
        this.action = data.actionName || NodeAction.CHOOSE;
        this.buttonActionName = `NODE_SELECTOR.${this.action}`;
        this.title = data.title;
        this.currentDirectoryId = data.currentFolderId;
        
        if ((data as any).multipleItemsSelected === true) {
            this.isShortcutDisabled = true;
            console.log('Bouton raccourci désactivé - Plusieurs éléments sélectionnés initialement');
        } else {
            this.isShortcutDisabled = false;
            console.log('Bouton raccourci activé - Un seul élément sélectionné');
        }
        
        if ((data as any).sourceNode) {
            this.sourceNode = (data as any).sourceNode;
            console.log('Nœud source récupéré:', this.sourceNode);
            console.log('Source node ID:', this.sourceNode.id);
            console.log('Source node name:', this.sourceNode.name);
            console.log('Source node isFolder:', this.sourceNode.isFolder);
        } else {
            console.warn('Aucun nœud source trouvé dans les données du dialogue!');
            console.log('Contenu de data:', data);
        }
    }

    ngOnInit() {
        console.log('=== CustomContentNodeSelectorComponent ngOnInit appelé ===');
        this.dialog
            .keydownEvents()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((event) => {
                if (event?.key === 'Escape') {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                    this.close();
                }
            });

        this.dialog
            .backdropClick()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                this.close();
            });

        this.dialog
            .afterOpened()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                this.overlayContainer.getContainerElement().setAttribute('role', 'main');
            });
    }

    close() {
        this.dialog.close();
        this.overlayContainer.getContainerElement().setAttribute('role', 'region');
    }

    onSelect(nodeList: any) {
        this.chosenNode = nodeList;
    }

    onSiteChange(siteTitle: any) {
        this.updateTitle(siteTitle);
    }

    onNavigationChange(pathElement: NodeEntryEvent) {
        // NodeEntryEvent extends BaseEvent<Node> which has the value property
        // Use type assertion to access the Node object
        const nodeValue = (pathElement as BaseEvent<Node>).value;
        this.currentDirectoryId = nodeValue.id;
        this.isLoading = true;
    }

    onClick(): void {
        this.data.select.next(this.chosenNode);
        this.close();
    }

    updateTitle(siteTitle: string) {
        if (this.action === NodeAction.CHOOSE && siteTitle) {
            this.title = this.getTitleTranslation(this.action, siteTitle);
        }
    }

    getTitleTranslation(action: NodeAction, name: string): string {
        return this.translation.instant(`NODE_SELECTOR.${action}_ITEM`, { name: this.translation.instant(name) });
    }

    getSelectedCount(): number {
        return this.chosenNode?.length || 0;
    }

    isCounterVisible(): boolean {
        return this.action === NodeAction.ATTACH || this.action === NodeAction.CHOOSE;
    }

    isMultipleSelection(): boolean {
        return this.data.selectionMode === 'multiple';
    }

    onError(error) {
        this.notificationService.showError(error);
    }

    isChooseButtonDisabled(): boolean {
        return !this.hasNodeSelected();
    }

    hasNodeSelected(): boolean {
        return this.chosenNode?.length > 0;
    }

    onShowingSearch(value: any) {
        this.showingSearch = value;
    }

    onCurrentFolder(currentFolder: any) {
        this.hasAllowableOperations = true; // Simplified for debugging
        this.breadcrumbFolderNode = currentFolder;
    }

    onFolderLoaded() {
        this.isLoading = false;
    }

    canPerformLocalUpload(): boolean {
        
        return false; 
    }

    isNotAllowedToUpload(): boolean {
        
        return true; 
    }

    isUploadEnabled(): boolean {
        
        return false; 
    }

    hasUploadError(): boolean {
        
        return false; 
    }

    getWarningMessage(): string {
        return 'NODE_SELECTOR.UPLOAD_DISABLED';
    }

    onTabSelectionChange(event: any) {
        this.selectedTabIndex = event;
    }

    onCreateShortcut(): void {
        console.log('=========== CREATION DE RACCOURCI ===========');
        console.log('Action actuelle:', this.action);
        console.log('Source node:', this.sourceNode);
        
        //check node source
        if (!this.sourceNode) {
            console.error('ERREUR: Source node null ou indéfini');
            console.log('Données complètes:', this.data);
            this.notificationService.showError('Source file or folder not found');
            return;
        }
        
        console.log('Source node ID:', this.sourceNode.id);
        console.log('Source node name:', this.sourceNode.name);
        
        //check destination
        if (!this.breadcrumbFolderNode && !this.chosenNode?.length) {
            this.notificationService.showWarning('Please select a destination folder');
            return;
        }

        //folder cible
        let targetFolder = this.breadcrumbFolderNode;
        
    
        if (this.chosenNode?.length && this.chosenNode[0].isFolder) {
            targetFolder = this.chosenNode[0];
            console.log('Using selected folder as target:', targetFolder.name);
        }
        
        const targetFolderId = targetFolder.id;
        console.log('Target folder ID:', targetFolderId);
        
        // right clicked node
        console.log('Source node (file/folder to create shortcut for):', this.sourceNode);
        
        // check source node
        if (!this.sourceNode || !this.sourceNode.id) {
            this.notificationService.showError('Invalid source node for shortcut');
            return;
        }
        
        const isFolder = this.sourceNode.isFolder;
        const timestamp = new Date().getTime();
        
        // metadata création
        const shortcutMetadata = {
            "name": `${this.sourceNode.name}-${timestamp}.url`,
            "nodeType": isFolder ? "app:folderlink" : "app:filelink",
            "properties": {
                "cm:destination": this.sourceNode.id,
                "app:icon": "app-logo"

            }
        };
        
        console.log('Creating shortcut for source node:', this.sourceNode.id, 'in target folder:', targetFolderId);
        console.log('Shortcut metadata:', shortcutMetadata);
        
        const params = [
            {}, // pathParams (empty)
            {"autoRename": "true"}, // queryParams with autoRename
            {}, // formParams (empty)
            {}, // headerParams (empty)
            shortcutMetadata, // body avec métadonnées pour créer le raccourci
            ['application/json'], // consumes
            ['application/json'] // produces
        ];
        
        // create shortcut
        const shortcutPromises = [
            this.apiService.getInstance().contentClient.callApi(
                'nodes/' + targetFolderId + '/children',
                'POST',
                ...params
            )
        ];
        
        // create or not
        Promise.all(shortcutPromises)
            .then(results => {
                console.log('Shortcuts created successfully:', results);
                
                // notification
                this.notificationService.showInfo(
                    results.length === 1
                        ? 'Shortcut created successfully'
                        : `${results.length} shortcuts created successfully`
                );
                
                // refresh page
                this.data.select.next(results.map(result => result.entry));
                
                // timing
                setTimeout(() => this.close(), 500);
            })
            .catch(error => {
                console.error('Error creating shortcuts:', error);
                // error message
                let errorMessage = 'Error creating shortcut(s)';
                
                // error handling
                if (error.response && error.response.body && error.response.body.error) {
                    errorMessage += ': ' + error.response.body.error.briefSummary;
                } else if (error.error && error.error.briefSummary) {
                    errorMessage += ': ' + error.error.briefSummary;
                } else if (error.message) {
                    errorMessage += ': ' + error.message;
                }
                
                this.notificationService.showError(errorMessage);
            });
    }
}