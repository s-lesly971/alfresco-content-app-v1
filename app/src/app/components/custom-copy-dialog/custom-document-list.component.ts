import { Component, Input, ViewEncapsulation, AfterViewInit, ViewChild } from '@angular/core';
import { DocumentListComponent } from '@alfresco/adf-content-services';
import { CustomShareDataTableAdapter } from './custom-share-datatable-adapter';
import { ThumbnailService } from '@alfresco/adf-core';
import { ContentService } from '@alfresco/adf-content-services';

/**
 * Composant qui utilise un DocumentListComponent et applique un adaptateur personnalisé
 * Cette approche utilise la composition au lieu de l'héritage pour éviter les problèmes
 * d'accès aux propriétés privées
 */
@Component({
  selector: 'app-custom-document-list',
  templateUrl: './custom-document-list.component.html',
  encapsulation: ViewEncapsulation.None
})
export class CustomDocumentListComponent implements AfterViewInit {
  // Le componentRef sera utilisé pour accéder au composant DocumentList
  @ViewChild('documentList') documentList: DocumentListComponent;
  
  // Propriétés réexposées du composant DocumentList d'origine
  @Input() display: string;
  @Input() node: any;
  @Input() currentFolderId: string;
  @Input() selectionMode: string = 'single';
  @Input() navigate: boolean = true;
  @Input() navigationMode: string = 'click';
  @Input() sorting: any[] = [];
  @Input() sortingMode: 'server' | 'client' = 'server';
  @Input() allowDropFiles: boolean = false;
  @Input() contentActions: any[] = [];
  @Input() folderActions: any[] = [];
  
  constructor(
    private thumbnailService: ThumbnailService,
    private contentService: ContentService
  ) {
    console.log('=== CustomDocumentListComponent instancié ===');
  }
  
  /**
   * Après que la vue soit initialisée, nous pouvons accéder au composant DocumentList
   * et remplacer son adaptateur par notre adaptateur personnalisé
   */
  ngAfterViewInit() {
    if (this.documentList && this.documentList.data) {
      console.log('=== CustomDocumentListComponent.ngAfterViewInit() - Application de l\'adaptateur personnalisé ===');
      
      // Créer et appliquer notre adaptateur personnalisé
      setTimeout(() => {
        const customAdapter = new CustomShareDataTableAdapter(
          this.thumbnailService,
          this.contentService,
          this.documentList.data.getColumns(),
          this.documentList.data.getSorting(),
          this.sortingMode,
          this.allowDropFiles
        );
        
        // Remplacer l'adaptateur standard
        this.documentList.data = customAdapter;
      });
    }
  }
}
