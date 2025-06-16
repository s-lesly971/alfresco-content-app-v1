import { Injectable, NgZone } from '@angular/core';
import { Observable, Subject, of } from 'rxjs';
import { Node } from '@alfresco/js-api';
import { NodeAction, ContentService } from '@alfresco/adf-content-services';
import { MatDialog } from '@angular/material/dialog';
import { TranslationService } from '@alfresco/adf-core';
import { CustomContentNodeSelectorComponent } from './custom-content-node-selector.component';

@Injectable({
  providedIn: 'root'
})
export class CustomContentNodeDialogService {
  
  static nonDocumentSiteContent = ['blog', 'calendar', 'dataLists', 'discussions', 'links', 'wiki'];
  
  constructor(
    private dialog: MatDialog,
    private contentService: ContentService,
    private translation: TranslationService,
    private ngZone: NgZone
  ) {
    console.log('=== CustomContentNodeDialogService instancié ===');
  }
  
  /**
   * Version personnalisée de openCopyMoveDialog qui utilise notre composant customisé
   * avec le bouton shortcut
   */
  openCopyMoveDialog(
    action: NodeAction, 
    contentEntry: Node, 
    permission?: string, 
    excludeSiteContent?: string[], 
    allContentEntities?: any[]
  ): Observable<Node[]> {
    console.log('=== CustomContentNodeDialogService.openCopyMoveDialog APPELÉ ===');
    console.log('Action:', action);
    console.log('ContentEntry:', contentEntry);
    console.log('Tous les éléments sélectionnés:', allContentEntities);
    console.log('Nombre d\'éléments:', allContentEntities ? allContentEntities.length : 1);
    console.log('Permission:', permission);
    console.log('ExcludeSiteContent:', excludeSiteContent);
    console.log('Dialog service disponible:', !!this.dialog);
    
    try {
      if (this.contentService.hasAllowableOperations(contentEntry, permission)) {
        const select = new Subject<Node[]>();
        // Créer la configuration de base du dialogue
        const data: any = {
          title: this.getTitleTranslation(action, contentEntry.name),
          actionName: action,
          selectionMode: 'single',
          currentFolderId: contentEntry.parentId,
          imageResolver: null,
          where: '(isFolder=true)',
          isSelectionValid: (entry: Node) => entry.isFolder,
          excludeSiteContent: excludeSiteContent || CustomContentNodeDialogService.nonDocumentSiteContent,
          select,
          sourceNode: contentEntry,
          multipleItemsSelected: allContentEntities && allContentEntities.length > 1
        };

        console.log('Ouverture du dialogue avec:', data);
        
        try {
          this.ngZone.run(() => {
            const dialogRef = this.dialog.open(CustomContentNodeSelectorComponent, {
              data,
              width: '630px',
              panelClass: 'adf-content-node-selector-dialog',
              disableClose: true
            });
            
            console.log('Dialogue ouvert avec succès:', dialogRef);

            dialogRef.afterClosed().subscribe({ 
              next: () => { 
                console.log('Dialogue fermé');
                select.complete(); 
              }
            });
          });
        } catch (dialogError) {
          console.error('ERREUR lors de l\'ouverture du dialogue:', dialogError);
          console.error('Stack trace:', dialogError.stack);
          throw dialogError;
        }
        
        return select;
      } else {
        console.error('Permission denied for copy dialog');
        return new Subject<Node[]>().asObservable();
      }
    } catch (error) {
      console.error('Erreur lors de l\'ouverture du dialogue:', error);
      console.error('Stack trace:', error.stack);
      return new Subject<Node[]>().asObservable();
    }
  }

  /**
   * Gets translation for the dialog title
   * @param action Name of the action to display in the dialog title
   * @param name Name of the content being copied
   */
  getTitleTranslation(action: NodeAction, name: string): string {
    return this.translation.instant(`NODE_SELECTOR.${action}_ITEM`, { name });
  }

  /**
   * Ouvre un dialogue pour la création de raccourcis
   * @param sourceNode Nœud source dont on veut créer un raccourci (fichier ou dossier source)
   * @param startFolderId ID du dossier de départ pour la navigation
   * @returns Observable qui émet les nœuds créés suite à l'opération
   */
  openShortcutDialog(sourceNode: Node, startFolderId?: string): Observable<Node[]> {
    console.log('=== openShortcutDialog appelé ===');
    console.log('Source node:', sourceNode);
    console.log('Start folder ID:', startFolderId);
    
    if (!sourceNode) {
      console.error('Aucun nœud source pour la création de raccourci');
      return of([]);
    }

    const select = new Subject<Node[]>();
    
    // Préparer la configuration du dialogue
    const data: any = {
      title: this.translation.instant('NODE_SELECTOR.CREATE_SHORTCUT_TITLE'),
      actionName: NodeAction.COPY, // Utiliser COPY pour que le bouton de raccourci soit visible
      currentFolderId: startFolderId || sourceNode.parentId,
      selectionMode: 'single',
      imageResolver: null,
      where: '(isFolder=true)',  // Limiter la sélection aux dossiers uniquement
      isSelectionValid: (entry: Node) => entry.isFolder,
      excludeSiteContent: CustomContentNodeDialogService.nonDocumentSiteContent,
      select,
      // Le nœud source est passé directement en propriété pour être utilisé dans le composant
      sourceNode: sourceNode
    };
    
    this.ngZone.run(() => {
      const dialogRef = this.dialog.open(CustomContentNodeSelectorComponent, {
        data,
        width: '630px',
        panelClass: 'adf-content-node-selector-dialog',
        disableClose: true
      });
      
      dialogRef.afterClosed().subscribe((results) => {
        if (results) {
          select.next(results);
        }
        select.complete();
      });
    });
    
    return select;
  }

  // Note: Nous utilisons directement this.dialog.open() dans openCopyMoveDialog
}