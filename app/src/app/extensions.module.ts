/*!
 * Copyright 2005-2025 Hyland Software, Inc. and its affiliates. All rights reserved.
 *
 * Alfresco Example Content Application
 *
 * This file is part of the Alfresco Example Content Application.
 * If the software was purchased under a paid Alfresco license, the terms of
 * the paid license agreement will prevail. Otherwise, the software is
 * provided under the following open source license terms:
 *
 * The Alfresco Example Content Application is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Lesser General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * The Alfresco Example Content Application is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU Lesser General Public License for more details.
 *
 * You should have received a copy of the GNU Lesser General Public License
 * from Hyland Software. If not, see <http://www.gnu.org/licenses/>.
 */


import { Injector, NgModule, NgZone, SimpleChanges } from '@angular/core';
import { Observable } from 'rxjs';
import { AcaFolderRulesModule } from '@alfresco/aca-content/folder-rules';
import { AosExtensionModule } from '@alfresco/aca-content/ms-office';
import { AcaAboutModule, DEV_MODE_TOKEN, PACKAGE_JSON } from '@alfresco/aca-content/about';
import { environment } from '../environments/environment';
import packageJson from 'package.json';
import { NewVersionUploaderDialogData, NewVersionUploaderService, NodeAction, ShareDataTableAdapter } from '@alfresco/adf-content-services';
import { ViewerComponent, DataColumn, DataRow } from '@alfresco/adf-core';
import { MatDialogConfig } from '@angular/material/dialog';
import { NodeActionsService } from 'projects/aca-content/src/lib/services/node-actions.service';
import { CustomContentNodeDialogService } from './components/custom-copy-dialog/custom-content-node-dialog.service';
import { CustomCopyDialogModule } from './components/custom-copy-dialog/custom-copy-dialog.module';

// Créer une variable globale pour stocker l'injecteur
let appInjector: Injector;

@NgModule({
  imports: [AosExtensionModule, AcaAboutModule, AcaFolderRulesModule, CustomCopyDialogModule],
  providers: [
    { provide: PACKAGE_JSON, useValue: packageJson },
    { provide: DEV_MODE_TOKEN, useValue: !environment.production }
  ]
})
export class AppExtensionsModule {
  constructor(
        private injector: Injector,
        private newVersionUploaderService: NewVersionUploaderService
    ) {
      // Stocker l'injecteur pour un usage global
      appInjector = this.injector;

      // Surcharge de NodeActionsService.getContentNodeSelection
      console.log('=== Mise en place de l\'interception de NodeActionsService.getContentNodeSelection ===');
      
      // Sauvegarde de la méthode originale getContentNodeSelection
      NodeActionsService.prototype['getContentNodeSelectionOriginal'] = NodeActionsService.prototype.getContentNodeSelection;
      
      // Surcharge globale 
      NodeActionsService.prototype.getContentNodeSelection = function(action, contentEntities, focusedElementOnCloseSelector) {
        console.log('>>> SURCHARGE: NodeActionsService.getContentNodeSelection intercepté', action);
        
        // Si c'est une action COPY, on utilise notre service personnalisé
        if (action === NodeAction.COPY) {
          console.log('>>> SURCHARGE: Action de COPIE détectée, redirection vers service personnalisé');
          
          // Obtenir le service via l'injecteur global que nous avons stocké
          const customDialogService = appInjector.get(CustomContentNodeDialogService);
          
          // Forcer l'exécution dans la zone Angular principale
          const ngZone = appInjector.get(NgZone);
          
          // Exécuter ceci dans la zone Angular pour assurer la compatibilité avec Material Dialog
          return new Observable<any[]>(observer => {
            ngZone.run(() => {
              try {
                console.log('Exécution dans NgZone via extensions.module');
                console.log('Nombre total d\'éléments sélectionnés:', contentEntities.length);
                
                const result = customDialogService.openCopyMoveDialog(
                  action, 
                  contentEntities[0].entry, 
                  "update", 
                  undefined, 
                  contentEntities
                );
                
                result.subscribe({
                  next: (nodes) => {
                    console.log('Nodes sélectionnés:', nodes);
                    observer.next(nodes);
                  },
                  error: (err) => observer.error(err),
                  complete: () => observer.complete()
                });
              } catch (error) {
                console.error('Erreur lors de l\'ouverture via extensions.module:', error);
                observer.error(error);
              }
            });
          });
        }
        
        // Sinon on utilise la méthode d'origine
        console.log('>>> Utilisation de la méthode d\'origine pour l\'action:', action);
        return this['getContentNodeSelectionOriginal'](action, contentEntities, focusedElementOnCloseSelector);
      };
      
      // Garde les autres surcharges existantes
      ViewerComponent.prototype['ngOnChangesSaveCd34'] = ViewerComponent.prototype.ngOnChanges;
      ViewerComponent.prototype.ngOnChanges = function (changes: SimpleChanges) {
        console.log("Test sur le composant ViewerComponent");
        this.ngOnChangesSaveCd34(changes);
      };
      
      this.newVersionUploaderService['openUploadNewVersionDialogSaveCD34'] = this.newVersionUploaderService['openUploadNewVersionDialog'];
      this.newVersionUploaderService['openUploadNewVersionDialog'] = function(
          data: NewVersionUploaderDialogData,
          config?: MatDialogConfig,
          selectorAutoFocusedOnClose?: string
      ) {
        console.log("Test sur le service newVersionUploaderService");
        return this.openUploadNewVersionDialogSaveCD34(data, config, selectorAutoFocusedOnClose);
      };
      
      // PERSONNALISATION GLOBALE DES ICÔNES
      // Sauvegarde de la méthode getValue originale
      console.log('=== Mise en place de la personnalisation globale des icônes ===');
      const originalGetValue = ShareDataTableAdapter.prototype.getValue;
      
      // Remplacer la méthode getValue pour tous les adaptateurs ShareDataTableAdapter
      ShareDataTableAdapter.prototype.getValue = function(row: DataRow, col: DataColumn): any {
        // Notre logique personnalisée uniquement pour la colonne des icônes
        if (col.key === '$thumbnail') {
          const node = row.node;
          
          if (node && node.entry) {
            // Raccourcis de fichiers (app:filelink)
            if (node.entry.nodeType === 'app:filelink') {
              return 'assets/images/ft_ic_filelink.svg';
            }
            
            // Fichiers .url
            if (!node.entry.isFolder && node.entry.name && 
                node.entry.name.toLowerCase().endsWith('.url')) {
              return 'assets/images/ft_ic_filelink.svg';
            }
            
            // Autres types de liens potentiels
            if (!node.entry.isFolder && node.entry.properties) {
              if (node.entry.properties['cm:destination'] || 
                  node.entry.aspectNames?.includes('cm:linked')) {
                return 'assets/images/ft_ic_filelink.svg';
              }
            }
          }
        }
        
        // Pour tous les autres cas, déléguer à la méthode parente originale
        return originalGetValue.call(this, row, col);
      };
    }
}
